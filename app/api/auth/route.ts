import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  hashPassword,
  verifyPassword,
  signJwtToken,
  setAuthCookie,
  clearAuthCookie,
  getSessionFromCookies,
} from '@/lib/auth';
import { generateShippingMark } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        whatsapp: true,
        company: true,
        role: true,
        shippingMark: true,
        countryCode: true,
        provider: true,
        isBlocked: true,
        avatar: true,
        createdAt: true,
      },
    });

    if (!user || user.isBlocked) {
      clearAuthCookie();
      return NextResponse.json({ success: false, error: 'User not found or blocked' }, { status: 403 });
    }

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'login';

    if (action === 'logout') {
      clearAuthCookie();
      return NextResponse.json({ success: true, message: 'Logged out successfully' });
    }

    const ip = getClientIp(request);
    const rl = checkRateLimit(`auth:${action}:${ip}`, action === 'register' ? 8 : 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: 'تم تجاوز عدد المحاولات المسموح. يرجى المحاولة بعد دقيقة.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json();

    if (action === 'login') {
      const { email, password } = body;
      if (!email || !password) {
        return NextResponse.json(
          { success: false, error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور' },
          { status: 400 }
        );
      }

      let user = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
      });

      if (!user) {
        return NextResponse.json(
          { success: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
          { status: 401 }
        );
      }

      const isPasswordValid = await verifyPassword(password, user.password);
      if (!isPasswordValid) {
        return NextResponse.json(
          { success: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
          { status: 401 }
        );
      }

      if (user.isBlocked) {
        return NextResponse.json(
          { success: false, error: 'تم حظر هذا الحساب من قبل الإدارة. يرجى التواصل مع الدعم الفني.' },
          { status: 403 }
        );
      }

      // Ensure every CLIENT has a unique China Shipping Mark
      if (user.role === 'CLIENT' && !user.shippingMark) {
        const count = await prisma.user.count();
        const mark = generateShippingMark(user.countryCode || 'EG', count + 1);
        user = await prisma.user.update({
          where: { id: user.id },
          data: { shippingMark: mark },
        });
      }

      const token = signJwtToken({
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      });

      setAuthCookie(token);

      const { password: _, ...safeUser } = user;
      return NextResponse.json({ success: true, user: safeUser, token });
    }

    if (action === 'register') {
      const { name, email, phone, whatsapp, company, password, countryCode } = body;

      const existing = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
      });

      if (existing) {
        return NextResponse.json(
          { success: false, error: 'هذا البريد الإلكتروني مسجل بالفعل' },
          { status: 400 }
        );
      }

      const hashedPassword = await hashPassword(password || '123456');
      const cleanCountry = ['EG', 'SA', 'AE'].includes((countryCode || '').toUpperCase())
        ? countryCode.toUpperCase()
        : 'EG';
      const userCount = await prisma.user.count();
      const shippingMark = generateShippingMark(cleanCountry, userCount + 1);

      const user = await prisma.user.create({
        data: {
          name,
          email: email.trim().toLowerCase(),
          phone: phone || '',
          whatsapp: whatsapp || phone || '',
          company: company || 'تاجر مستورد',
          password: hashedPassword,
          role: 'CLIENT',
          countryCode: cleanCountry,
          shippingMark,
        },
      });

      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'مرحباً بك في منظومة فيجن للتجارة والشحن البحري!',
          message: `تم تفعيل حسابك وإصدار ماركة الشحن الصينية الخاصة بك (${shippingMark}). يمكنك الآن الشراء من المصانع أو طلب شحن بضاعتك.`,
          link: '/portal',
          type: 'SYSTEM',
        },
      });

      await recordAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorRole: 'CLIENT',
        action: 'CLIENT_REGISTERED',
        entityType: 'USER',
        entityId: user.id,
        summaryAr: `تسجيل حساب عميل جديد (${user.name}) بكود ماركة شحن ${shippingMark}`,
      });

      const token = signJwtToken({
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      });

      setAuthCookie(token);

      const { password: _, ...safeUser } = user;
      return NextResponse.json({ success: true, user: safeUser, token });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Auth error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
