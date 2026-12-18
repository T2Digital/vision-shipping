import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { trackingNumber: string } }
) {
  try {
    const trackingNumber = params.trackingNumber.trim().toUpperCase();

    const shipment = await prisma.shipment.findUnique({
      where: { trackingNumber },
      include: {
        stages: { orderBy: { stageIndex: 'asc' } },
        documents: { orderBy: { createdAt: 'desc' } },
        domesticCourier: {
          select: {
            id: true,
            nameAr: true,
            nameEn: true,
            countryCode: true,
            estimatedDays: true,
            contactPhone: true,
          },
        },
        masterContainer: {
          select: {
            containerCode: true,
            containerNumber: true,
            vesselName: true,
            voyageNumber: true,
            originPort: true,
            destinationPort: true,
          },
        },
      },
    });

    if (!shipment) {
      return NextResponse.json(
        { success: false, error: 'لم يتم العثور على شحنة بهذا الرقم. تأكد من إدخال رقم صحيح مثل VS-2026-1001' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, shipment });
  } catch (error: any) {
    console.error('Error in tracking lookup:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
