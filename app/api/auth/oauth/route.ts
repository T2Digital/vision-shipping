import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signJwtToken, setAuthCookie } from '@/lib/auth';
import { generateShippingMark } from '@/lib/api-guard';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Verifies a Firebase ID token against Google's official Identity Toolkit endpoint.
 * Never trusts raw email/role fields from the client body.
 */
async function verifyFirebaseIdToken(idToken: string): Promise<{
  email: string;
  emailVerified: boolean;
  name: string;
  avatar: string | null;
  uid: string;
} | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey || !idToken) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        cache: 'no-store',
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const acct = data?.users?.[0];
    if (!acct?.email || !acct?.localId) return null;

    return {
      email: String(acct.email).trim().toLowerCase(),
      emailVerified: Boolean(acct.emailVerified),
      name: acct.displayName || String(acct.email).split('@')[0],
      avatar: acct.photoUrl || null,
      uid: String(acct.localId),
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`oauth:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: 'تم تجاوز عدد المحاولات المسموح. يرجى الانتظار قليلاً.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const { provider, idToken } = body || {};
    const cleanProvider = String(provider || 'GOOGLE').toUpperCase();

    if (cleanProvider !== 'GOOGLE') {
      return NextResponse.json(
        { success: false, error: 'مزود الخدمة غير مدعوم حالياً' },
        { status: 400 }
      );
    }

    if (!idToken || typeof idToken !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error:
            'تسجيل الدخول عبر Google يتطلب تفعيل مفاتيح Firebase (NEXT_PUBLIC_FIREBASE_API_KEY) وتمرير رمز تحقق idToken رسمي.',
        },
        { status: 401 }
      );
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified || !verified.emailVerified) {
      return NextResponse.json(
        { success: false, error: 'تعذر التحقق من هوية حساب Google أو البريد الإلكتروني غير موثّق.' },
        { status: 401 }
      );
    }

    let user = await prisma.user.findUnique({
      where: { email: verified.email },
    });

    if (user) {
      if (user.isBlocked) {
        return NextResponse.json(
          { success: false, error: 'تم حظر هذا الحساب من قبل الإدارة. يرجى التواصل مع الدعم الفني.' },
          { status: 403 }
        );
      }

      if (user.provider === 'LOCAL' || !user.providerId) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            provider: 'GOOGLE',
            providerId: verified.uid,
            avatar: verified.avatar || user.avatar,
          },
        });
      }
    } else {
      const userCount = await prisma.user.count();
      const shippingMark = generateShippingMark('EG', userCount + 1);
      user = await prisma.user.create({
        data: {
          name: verified.name || 'مستخدم Google',
          email: verified.email,
          phone: '',
          role: 'CLIENT',
          provider: 'GOOGLE',
          providerId: verified.uid,
          avatar: verified.avatar,
          shippingMark,
        },
      });

      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'مرحباً بك في منصة فيجن للشحن البحري! 🚢',
          message: 'تم إنشاء حسابك بنجاح عبر Google. يمكنك الآن تقديم طلبات الشحن وتتبع بضائعك مباشرة.',
          link: '/portal',
          type: 'SYSTEM',
        },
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
    return NextResponse.json({
      success: true,
      user: safeUser,
      message: 'تم تسجيل الدخول بنجاح عبر Google',
    });
  } catch (error: any) {
    console.error('OAuth Error:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء تسجيل الدخول عبر Google' }, { status: 500 });
  }
}
