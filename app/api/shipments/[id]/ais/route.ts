import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { fetchVesselAisTelemetry, getAisStatusMeta } from '@/lib/ais-tracking';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const key = decodeURIComponent(params.id || '').trim();
    if (key === 'status') {
      return NextResponse.json({ success: true, ais: getAisStatusMeta() });
    }

    const shipment = await prisma.shipment.findFirst({
      where: {
        OR: [{ id: key }, { trackingNumber: key.toUpperCase() }],
      },
      select: {
        id: true,
        trackingNumber: true,
        vesselName: true,
        currentStageIndex: true,
        destinationPort: true,
        supplierCity: true,
        estimatedArrival: true,
      },
    });

    if (!shipment) {
      return NextResponse.json({ success: false, error: 'الشحنة غير موجودة' }, { status: 404 });
    }

    const telemetry = await fetchVesselAisTelemetry({
      vesselName: shipment.vesselName || 'COSCO SHIPPING GEMINI',
      currentStageIndex: shipment.currentStageIndex,
      destinationPort: shipment.destinationPort,
      originPort: shipment.supplierCity,
      estimatedArrival: shipment.estimatedArrival,
    });

    return NextResponse.json({
      success: true,
      trackingNumber: shipment.trackingNumber,
      telemetry,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
