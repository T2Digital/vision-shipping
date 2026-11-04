import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromCookies, hashPassword, verifyPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'غير مصرح لك بالوصول' }, { status: 401 });
    }

    const body = await request.json();
    const { name, phone, whatsapp, company, currentPassword, newPassword } = body;

    const user = await prisma.user.findUnique({
      where: { id: session.id },
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'المستخدم غير موجود' }, { status: 404 });
    }

    const updateData: any = {};
    if (name) updateData.name = name.trim();
    if (phone !== undefined) updateData.phone = phone.trim();
    if (whatsapp !== undefined) updateData.whatsapp = whatsapp.trim();
    if (company !== undefined) updateData.company = company.trim();

    // If changing password
    if (newPassword) {
      if (user.provider === 'LOCAL' && !currentPassword) {
        return NextResponse.json(
          { success: false, error: 'يجب إدخال كلمة المرور الحالية لتغيير كلمة المرور' },
          { status: 400 }
        );
      }

      if (user.provider === 'LOCAL') {
        const isValid = await verifyPassword(currentPassword, user.password);
        if (!isValid) {
          return NextResponse.json(
            { success: false, error: 'كلمة المرور الحالية غير صحيحة' },
            { status: 400 }
          );
        }
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { success: false, error: 'يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف' },
          { status: 400 }
        );
      }

      updateData.password = await hashPassword(newPassword);
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        whatsapp: true,
        company: true,
        role: true,
        provider: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'تم تحديث البيانات بنجاح',
      user: updatedUser,
    });
  } catch (error: any) {
    console.error('Profile update error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
