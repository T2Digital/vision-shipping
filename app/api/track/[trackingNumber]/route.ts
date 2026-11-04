import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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
