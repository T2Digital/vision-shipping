import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/api-guard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId');
    const search = searchParams.get('search');
    const country = searchParams.get('country');
    const masterContainerId = searchParams.get('masterContainerId');

    const where: any = {};
    // Zero-Trust isolation: CLIENT can only view their own shipments
    if (session.role === 'CLIENT') {
      where.userId = session.id;
    } else if (requestedUserId) {
      where.userId = requestedUserId;
    }

    if (country) where.destinationCountry = country.toUpperCase();
    if (masterContainerId) where.masterContainerId = masterContainerId;

    if (search) {
      where.OR = [
        { trackingNumber: { contains: search } },
        { clientName: { contains: search } },
        { containerNumber: { contains: search } },
        { billOfLading: { contains: search } },
        { acidNumber: { contains: search } },
        { domesticAwb: { contains: search } },
      ];
    }

    const shipments = await prisma.shipment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        stages: { orderBy: { stageIndex: 'asc' } },
        documents: { orderBy: { createdAt: 'desc' } },
        user: { select: { name: true, phone: true, company: true, shippingMark: true, countryCode: true } },
        domesticCourier: {
          select: { id: true, nameAr: true, nameEn: true, countryCode: true, estimatedDays: true, contactPhone: true },
        },
        masterContainer: {
          select: { id: true, containerCode: true, containerNumber: true, vesselName: true, status: true },
        },
      },
    });

    return NextResponse.json({ success: true, shipments });
  } catch (error: any) {
    console.error('Error fetching shipments:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
