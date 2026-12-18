import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSettingsMap } from '@/lib/settings';
import { verifyPaymobHmac } from '@/lib/paymob';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

async function settlePaymobTransaction(
  transactionRef: string,
  paymobTransactionId: string,
  isSuccess: boolean,
  rawPayload: any
) {
  const tx = await prisma.paymentTransaction.findUnique({
    where: { transactionRef },
  });

  if (!tx) return null;
  if (tx.status === 'PAID') return tx;

  if (!isSuccess) {
    return prisma.paymentTransaction.update({
      where: { id: tx.id },
      data: {
        status: 'FAILED',
        paymobTransactionId,
        rawPayloadJson: JSON.stringify(rawPayload),
      },
    });
  }

  const updatedTx = await prisma.paymentTransaction.update({
    where: { id: tx.id },
    data: {
      status: 'PAID',
      paymobTransactionId,
      reviewedBy: 'PAYMOB_WEBHOOK',
      reviewNotes: 'تم السداد الإلكتروني الفوري عبر بوابة Paymob',
      rawPayloadJson: JSON.stringify(rawPayload),
    },
  });

  if (tx.shipmentId) {
    const sh = await prisma.shipment.findUnique({ where: { id: tx.shipmentId } });
    if (sh) {
      const newPaid = sh.paidAmountUSD + tx.amountUSD;
      await prisma.shipment.update({
        where: { id: sh.id },
        data: {
          paidAmountUSD: newPaid,
          paymentStatus: newPaid >= sh.totalAmountUSD ? 'PAID' : 'PARTIAL',
        },
      });
    }
  }

  if (tx.productOrderId) {
    const ord = await prisma.productOrder.findUnique({ where: { id: tx.productOrderId } });
    if (ord) {
      const newPaid = ord.paidAmountUSD + tx.amountUSD;
      await prisma.productOrder.update({
        where: { id: ord.id },
        data: {
          paidAmountUSD: newPaid,
          paymentStatus: newPaid >= ord.totalAmountUSD ? 'PAID' : 'PARTIAL',
          status: ord.status === 'PENDING' ? 'CONFIRMED' : ord.status,
        },
      });
    }
  }

  if (tx.userId) {
    await prisma.notification.create({
      data: {
        userId: tx.userId,
        title: `تم تأكيد الدفع الإلكتروني عبر Paymob (${tx.transactionRef}) ✅`,
        message: `تم تحصيل مبلغ ${tx.amountLocal.toLocaleString()} ${tx.currency} بنجاح وقيده في حسابك فوراً.`,
        link: '/portal',
        type: 'PAYMENT',
      },
    });
  }

  await recordAuditLog({
    actorName: 'Paymob Gateway',
    actorRole: 'SYSTEM',
    action: 'PAYMOB_PAYMENT_CONFIRMED',
    entityType: 'PAYMENT',
    entityId: tx.id,
    summaryAr: `تحصيل إلكتروني ناجح عبر Paymob (${tx.transactionRef}) بقيمة ${tx.amountLocal} ${tx.currency}`,
  });

  return updatedTx;
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const hmac = searchParams.get('hmac') || '';
    const body = await request.json();
    const obj = body.obj || body;

    const settings = await getSettingsMap(true);
    if (settings.paymob_hmac_secret) {
      const valid = verifyPaymobHmac(obj, hmac, settings.paymob_hmac_secret);
      if (!valid) {
        return NextResponse.json({ success: false, error: 'Invalid Paymob HMAC signature' }, { status: 401 });
      }
    }

    const merchantOrderRef =
      obj.order?.merchant_order_id || obj.special_reference || obj.merchant_order_id || '';
    const isSuccess = obj.success === true || obj.success === 'true';
    const paymobTxId = String(obj.id || '');

    if (!merchantOrderRef) {
      return NextResponse.json({ success: false, error: 'Missing merchant_order_id' }, { status: 400 });
    }

    await settlePaymobTransaction(merchantOrderRef, paymobTxId, isSuccess, body);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Paymob webhook error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
