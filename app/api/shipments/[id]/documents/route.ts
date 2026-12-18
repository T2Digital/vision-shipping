import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const { id } = params;
    const body = await request.json();

    const shipment = await prisma.shipment.findUnique({ where: { id } });
    if (!shipment) {
      return NextResponse.json({ success: false, error: 'الشحنة غير موجودة' }, { status: 404 });
    }

    if (session.role === 'CLIENT' && shipment.userId && shipment.userId !== session.id) {
      return NextResponse.json({ success: false, error: 'غير مصرح لك برفع مستند لهذه الشحنة' }, { status: 403 });
    }

    const docType = body.docType || body.type || 'OTHER';

    const document = await prisma.shipmentDocument.create({
      data: {
        shipmentId: id,
        title: body.title || 'مستند شحنة',
        docType,
        fileUrl: body.fileUrl,
        fileSize: body.fileSize || '1.2 MB',
      },
    });

    // If client uploaded a payment receipt, create a pending PaymentTransaction for Finance review
    if (docType === 'PAYMENT_RECEIPT') {
      const txCount = await prisma.paymentTransaction.count();
      await prisma.paymentTransaction.create({
        data: {
          transactionRef: `VS-PAY-${new Date().getFullYear()}-${1001 + txCount}`,
          userId: shipment.userId || session.id,
          shipmentId: shipment.id,
          gateway: 'BANK_TRANSFER',
          amountUSD: parseFloat(body.amountUSD) || Math.max(0, shipment.totalAmountUSD - shipment.paidAmountUSD),
          currency: 'USD',
          exchangeRate: 1,
          amountLocal: parseFloat(body.amountUSD) || Math.max(0, shipment.totalAmountUSD - shipment.paidAmountUSD),
          status: 'UNDER_REVIEW',
          receiptUrl: body.fileUrl,
        },
      });
    }

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'SHIPMENT_DOCUMENT_UPLOADED',
      entityType: 'SHIPMENT',
      entityId: id,
      summaryAr: `رفع مستند (${document.title} - ${docType}) للشحنة ${shipment.trackingNumber}`,
    });

    return NextResponse.json({ success: true, document });
  } catch (error: any) {
    console.error('Error adding document:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
