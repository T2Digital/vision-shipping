import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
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
        isBlocked: true,
        createdAt: true,
        _count: {
          select: {
            quoteRequests: true,
            shipments: true,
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

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, isBlocked, role, name, phone, company } = body;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        isBlocked: isBlocked !== undefined ? isBlocked : undefined,
        role: role || undefined,
        name: name || undefined,
        phone: phone || undefined,
        company: company || undefined,
      },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    console.error('Error updating user:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
