import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff } from '@/lib/api-guard';
import { hashPassword } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { errorResponse } = requireStaff(request, ['ADMIN']);
    if (errorResponse) return errorResponse;

    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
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
        isBlocked: true,
        createdAt: true,
        _count: {
          select: {
            quoteRequests: true,
            shipments: true,
            productOrders: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const { name, email, phone, whatsapp, company, role, password, countryCode } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'الاسم والبريد الإلكتروني وكلمة المرور مطلوبة' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'هذا البريد الإلكتروني مسجل بالفعل' },
        { status: 400 }
      );
    }

    const validRoles = ['CLIENT', 'ADMIN', 'PRICING', 'OPERATIONS', 'FINANCE'];
    const assignedRole = validRoles.includes(role) ? role : 'OPERATIONS';
    const hashedPassword = await hashPassword(password);

    const created = await prisma.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        phone: phone || '',
        whatsapp: whatsapp || phone || '',
        company: company || 'VISION SHIPPING TEAM',
        role: assignedRole,
        countryCode: countryCode || 'EG',
        password: hashedPassword,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'STAFF_OR_USER_CREATED',
      entityType: 'USER',
      entityId: created.id,
      summaryAr: `إضافة مستخدم/موظف جديد: ${created.name} بصلاحية ${assignedRole}`,
    });

    const { password: _, ...safeUser } = created;
    return NextResponse.json({ success: true, user: safeUser });
  } catch (error: any) {
    console.error('Error creating user:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const { id, isBlocked, role, name, phone, company, newPassword } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'معرّف المستخدم مطلوب' }, { status: 400 });
    }

    const updateData: any = {
      isBlocked: isBlocked !== undefined ? Boolean(isBlocked) : undefined,
      role: role || undefined,
      name: name || undefined,
      phone: phone || undefined,
      company: company || undefined,
    };

    if (newPassword && newPassword.length >= 4) {
      updateData.password = await hashPassword(newPassword);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: isBlocked !== undefined ? (isBlocked ? 'USER_BLOCKED' : 'USER_UNBLOCKED') : 'USER_UPDATED',
      entityType: 'USER',
      entityId: updated.id,
      summaryAr: `تحديث بيانات/صلاحية الحساب (${updated.name}) — الدور: ${updated.role} — محظور: ${updated.isBlocked ? 'نعم' : 'لا'}`,
    });

    const { password: _, ...safeUser } = updated;
    return NextResponse.json({ success: true, user: safeUser });
  } catch (error: any) {
    console.error('Error updating user:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
