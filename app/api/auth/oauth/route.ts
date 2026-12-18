import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signJwtToken, setAuthCookie } from '@/lib/auth';
import { generateShippingMark } from '@/lib/api-guard';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { provider, email, name, providerId, avatar } = body;

    if (!provider || !email) {
      return NextResponse.json(
        { success: false, error: 'مزود الخدمة والبريد الإلكتروني مطلوبان' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanProvider = (provider || 'GOOGLE').toUpperCase();

    if (cleanProvider !== 'GOOGLE') {
      return NextResponse.json(
        { success: false, error: 'مزود الخدمة غير مدعوم حالياً' },
        { status: 400 }
      );
    }

    // Check if user exists
    let user = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (user) {
      if (user.isBlocked) {
        return NextResponse.json(
          { success: false, error: 'تم حظر هذا الحساب من قبل الإدارة. يرجى التواصل مع الدعم الفني.' },
          { status: 403 }
        );
      }

      // Update provider if not set
      if (user.provider === 'LOCAL') {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            provider: cleanProvider,
            providerId: providerId || user.providerId,
            avatar: avatar || user.avatar,
          },
        });
      }
    } else {
      // Create new client user via Google
      const userCount = await prisma.user.count();
      const shippingMark = generateShippingMark('EG', userCount + 1);
      user = await prisma.user.create({
        data: {
          name: name || 'مستخدم Google',
          email: cleanEmail,
          phone: '',
          role: 'CLIENT',
          provider: 'GOOGLE',
          providerId: providerId || `google_${Date.now()}`,
          avatar: avatar || null,
          shippingMark,
        },
      });

      // Send Welcome In-App Notification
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

    // Sign JWT and set HttpOnly Cookie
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
      token,
      message: 'تم تسجيل الدخول بنجاح عبر Google',
    });
  } catch (error: any) {
    console.error('OAuth Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
