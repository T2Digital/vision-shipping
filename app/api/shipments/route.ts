import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const search = searchParams.get('search');

    const where: any = {};
    if (userId) where.userId = userId;
    if (search) {
      where.OR = [
        { trackingNumber: { contains: search } },
        { clientName: { contains: search } },
        { containerNumber: { contains: search } },
        { billOfLading: { contains: search } },
      ];
    }

    const shipments = await prisma.shipment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        stages: { orderBy: { stageIndex: 'asc' } },
        documents: { orderBy: { createdAt: 'desc' } },
        user: { select: { name: true, phone: true, company: true } },
      },
    });

    return NextResponse.json({ success: true, shipments });
  } catch (error: any) {
    console.error('Error fetching shipments:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
