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

    const shipment = await prisma.shipment.findUnique({ where: { id } });
    if (!shipment) {
      return NextResponse.json({ success: false, error: 'Shipment not found' }, { status: 404 });
    }

    const paidAmount = parseFloat(body.paidAmountUSD) || 0;
    const totalAmount = body.totalAmountUSD ? parseFloat(body.totalAmountUSD) : shipment.totalAmountUSD;

    let paymentStatus = 'UNPAID';
    if (paidAmount >= totalAmount && totalAmount > 0) {
      paymentStatus = 'PAID';
    } else if (paidAmount > 0) {
      paymentStatus = 'PARTIAL';
    }

    const updated = await prisma.shipment.update({
      where: { id },
      data: {
        paidAmountUSD: paidAmount,
        totalAmountUSD: totalAmount,
        paymentStatus,
      },
    });

    return NextResponse.json({ success: true, shipment: updated });
  } catch (error: any) {
    console.error('Error updating payment:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
