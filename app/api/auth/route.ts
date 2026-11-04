import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { 
  hashPassword, 
  verifyPassword, 
  signJwtToken, 
  setAuthCookie, 
  clearAuthCookie, 
  getSessionFromCookies 
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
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
        isBlocked: true,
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

    const body = await request.json();

    if (action === 'login') {
      const { email, password } = body;
      const user = await prisma.user.findUnique({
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

      // Generate JWT and set HttpOnly cookie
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
      const { name, email, phone, whatsapp, company, password } = body;

      const existing = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
      });

      if (existing) {
        return NextResponse.json(
          { success: false, error: 'هذا البريد الإلكتروني مسجل بالفعل' },
          { status: 400 }
        );
      }

      // Hash password with bcrypt before storing in database
      const hashedPassword = await hashPassword(password || '123456');

      const user = await prisma.user.create({
        data: {
          name,
          email: email.trim().toLowerCase(),
          phone,
          whatsapp: whatsapp || phone,
          company: company || 'تاجر مستورد',
          password: hashedPassword,
          role: 'CLIENT',
        },
      });

      // Send welcome notification
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'مرحباً بك في منصة فيجن للشحن البحري!',
          message: 'تم تفعيل حسابك بنجاح بأعلى معايير التشفير والأمان. يمكنك الآن طلب عروض الأسعار ومتابعة شحناتك.',
          type: 'SYSTEM',
        },
      });

      // Generate session token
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
