import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();

    const updatedShipment = await prisma.shipment.update({
      where: { id },
      data: {
        deliveryType: body.deliveryType, // PORT_PICKUP or WAREHOUSE_DELIVERY
        warehouseAddress: body.warehouseAddress || null,
        deliveryPhone: body.deliveryPhone || null,
        deliveryCostUSD: body.deliveryCostUSD ? parseFloat(body.deliveryCostUSD) : undefined,
      },
    });

    return NextResponse.json({ success: true, shipment: updatedShipment });
  } catch (error: any) {
    console.error('Error updating delivery details:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
