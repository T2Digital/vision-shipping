import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { success: false, error: 'البريد الإلكتروني مطلوب' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) {
      // For security, don't leak whether email exists
      return NextResponse.json({
        success: true,
        message: 'إذا كان البريد مسجلاً لدينا، فستصلك تعليمات استعادة كلمة المرور خلال ثوانٍ.',
      });
    }

    // Generate random 32-byte hex token valid for 30 minutes
    const resetToken = crypto.randomBytes(24).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000); // 30 mins

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiry,
      },
    });

    // In a real environment, send email/SMS. In our system, we provide the direct reset link
    const resetLink = `/reset-password?token=${resetToken}`;

    // Also dispatch in-app notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'طلب استعادة كلمة المرور',
        message: `تم إنشاء رمز استعادة كلمة المرور الخاص بحسابك. ينتهي بعد 30 دقيقة.`,
        link: resetLink,
        type: 'SYSTEM',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'تم إرسال رابط استعادة كلمة المرور بنجاح.',
      resetToken, // Returned for dev/testing ease
      resetLink,
    });
  } catch (error: any) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
