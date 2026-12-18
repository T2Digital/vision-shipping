import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'FINANCE']);
    if (errorResponse || !session) return errorResponse!;

    const { id } = params;
    const body = await request.json();

    const shipment = await prisma.shipment.findUnique({ where: { id } });
    if (!shipment) {
      return NextResponse.json({ success: false, error: 'Shipment not found' }, { status: 404 });
    }

    const paidAmount = parseFloat(body.paidAmountUSD) || 0;
    const totalAmount =
      body.totalAmountUSD !== undefined ? parseFloat(body.totalAmountUSD) : shipment.totalAmountUSD;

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

    if (shipment.userId) {
      await prisma.notification.create({
        data: {
          userId: shipment.userId,
          title: `تحديث الرصيد المالي للشحنة ${shipment.trackingNumber} 💳`,
          message: `تم اعتماد المبلغ المسدد بقيمة $${paidAmount.toLocaleString()} من إجمالي $${totalAmount.toLocaleString()} USD.`,
          link: '/portal',
          type: 'PAYMENT',
        },
      });
    }

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'SHIPMENT_PAYMENT_UPDATED',
      entityType: 'PAYMENT',
      entityId: id,
      summaryAr: `تحديث مدفوعات الشحنة (${shipment.trackingNumber}): المسدد $${paidAmount} من $${totalAmount} (${paymentStatus})`,
    });

    return NextResponse.json({ success: true, shipment: updated });
  } catch (error: any) {
    console.error('Error updating payment:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
