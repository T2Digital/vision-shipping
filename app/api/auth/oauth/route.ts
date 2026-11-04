import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signJwtToken, setAuthCookie } from '@/lib/auth';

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
    const cleanProvider = (provider || '').toUpperCase(); // 'GOOGLE' | 'APPLE'

    if (!['GOOGLE', 'APPLE'].includes(cleanProvider)) {
      return NextResponse.json(
        { success: false, error: 'مزود الخدمة غير مدعوم' },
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
      // Create new client user via Google/Apple
      user = await prisma.user.create({
        data: {
          name: name || (cleanProvider === 'GOOGLE' ? 'مستخدم Google' : 'مستخدم Apple'),
          email: cleanEmail,
          phone: '',
          role: 'CLIENT',
          provider: cleanProvider,
          providerId: providerId || `${cleanProvider.toLowerCase()}_${Date.now()}`,
          avatar: avatar || null,
        },
      });

      // Send Welcome In-App Notification
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'مرحباً بك في منصة فيجن للشحن البحري! 🚢',
          message: `تم إنشاء حسابك بنجاح عبر ${cleanProvider === 'GOOGLE' ? 'Google' : 'Apple'}. يمكنك الآن تقديم طلبات الشحن وتتبع بضائعك مباشرة.`,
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
      message: `تم تسجيل الدخول بنجاح عبر ${cleanProvider === 'GOOGLE' ? 'Google' : 'Apple'}`,
    });
  } catch (error: any) {
    console.error('OAuth Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
