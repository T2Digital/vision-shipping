import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff } from '@/lib/api-guard';
import { dispatchToCourier } from '@/lib/couriers/adapters';
import type { CourierAdapterType } from '@/lib/couriers/types';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const { shipmentId, courierId } = body || {};

    if (!shipmentId || !courierId) {
      return NextResponse.json(
        { success: false, error: 'يجب تحديد الشحنة وشركة الشحن الداخلي' },
        { status: 400 }
      );
    }

    const [shipment, courier] = await Promise.all([
      prisma.shipment.findUnique({ where: { id: shipmentId } }),
      prisma.domesticCourier.findUnique({ where: { id: courierId } }),
    ]);

    if (!shipment || !courier) {
      return NextResponse.json(
        { success: false, error: 'الشحنة أو شركة التوصيل غير موجودة' },
        { status: 404 }
      );
    }

    const result = await dispatchToCourier(
      {
        code: courier.code,
        adapterType: (courier.apiAdapterType || 'MANUAL') as CourierAdapterType,
        apiEndpoint: courier.apiEndpoint,
        apiKey: courier.apiKey,
        trackingUrlTemplate: courier.trackingUrlTemplate,
      },
      {
        shipmentId: shipment.id,
        trackingNumber: shipment.trackingNumber,
        recipientName: shipment.clientName,
        recipientPhone: shipment.deliveryPhone || shipment.clientPhone,
        city: shipment.deliveryCity || 'Cairo',
        address: shipment.warehouseAddress || shipment.destinationPort,
        weightKg: shipment.grossWeightKg || 10,
        cbm: shipment.volumeCBM || 1,
        pieces: shipment.packagesCount || 1,
        description: shipment.cargoDescription,
      }
    );

    const updatedShipment = await prisma.shipment.update({
      where: { id: shipment.id },
      data: {
        domesticCourierId: courier.id,
        domesticAwb: result.awb,
        domesticTrackingUrl: result.trackingUrl,
        domesticStatus: 'DISPATCHED',
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'COURIER_DISPATCHED',
      entityType: 'SHIPMENT',
      entityId: shipment.id,
      summaryAr: `إصدار بوليصة شحن داخلي عبر ${courier.nameAr} (${result.awb} • ${result.mode})`,
    });

    return NextResponse.json({
      success: true,
      dispatch: result,
      shipment: updatedShipment,
    });
  } catch (error: any) {
    console.error('Courier dispatch error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
