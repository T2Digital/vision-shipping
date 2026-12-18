import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireStaff } from '@/lib/api-guard';
import { getSettingsMap, convertUsdToRegional } from '@/lib/settings';
import { createPaymobCheckoutSession } from '@/lib/paymob';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const where: any = {};
    if (session.role === 'CLIENT') {
      where.userId = session.id;
    }
    if (status) where.status = status;

    const transactions = await prisma.paymentTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true, phone: true, shippingMark: true } },
        shipment: { select: { id: true, trackingNumber: true, totalAmountUSD: true, paidAmountUSD: true } },
        productOrder: { select: { id: true, orderNumber: true, totalAmountUSD: true, paidAmountUSD: true } },
      },
    });

    return NextResponse.json({ success: true, transactions });
  } catch (error: any) {
    console.error('Error fetching payments:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const {
      shipmentId,
      productOrderId,
      gateway = 'BANK_TRANSFER', // PAYMOB | BANK_TRANSFER | INSTAPAY | COD
      amountUSD,
      currency = 'EGP',
      receiptUrl,
    } = body;

    if (!shipmentId && !productOrderId) {
      return NextResponse.json(
        { success: false, error: 'يجب تحديد الشحنة أو طلب الشراء المراد سداده' },
        { status: 400 }
      );
    }

    const settings = await getSettingsMap(true);
    let targetUsd = parseFloat(amountUSD) || 0;
    let customerName = session.name;
    let customerPhone = '+201000000000';
    let customerEmail = session.email;

    if (shipmentId) {
      const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
      if (!shipment) {
        return NextResponse.json({ success: false, error: 'الشحنة غير موجودة' }, { status: 404 });
      }
      if (session.role === 'CLIENT' && shipment.userId && shipment.userId !== session.id) {
        return NextResponse.json({ success: false, error: 'غير مصرح لك بسداد هذه الشحنة' }, { status: 403 });
      }
      if (!targetUsd) targetUsd = Math.max(1, shipment.totalAmountUSD - shipment.paidAmountUSD);
      customerName = shipment.clientName || customerName;
      customerPhone = shipment.clientPhone || customerPhone;
    }

    if (productOrderId) {
      const order = await prisma.productOrder.findUnique({ where: { id: productOrderId } });
      if (!order) {
        return NextResponse.json({ success: false, error: 'طلب الشراء غير موجود' }, { status: 404 });
      }
      if (session.role === 'CLIENT' && order.userId && order.userId !== session.id) {
        return NextResponse.json({ success: false, error: 'غير مصرح لك بسداد هذا الطلب' }, { status: 403 });
      }
      if (!targetUsd) targetUsd = Math.max(1, order.totalAmountUSD - order.paidAmountUSD);
      customerName = order.clientName || customerName;
      customerPhone = order.clientPhone || customerPhone;
      customerEmail = order.clientEmail || customerEmail;
    }

    const regional = convertUsdToRegional(targetUsd, currency, settings);
    const txCount = await prisma.paymentTransaction.count();
    const transactionRef = `VS-PAY-${new Date().getFullYear()}-${1001 + txCount}`;
    const originUrl = new URL(request.url).origin;

    // Option 1: Paymob Online Payment
    if (gateway === 'PAYMOB') {
      const paymobSession = await createPaymobCheckoutSession({
        transactionRef,
        amountLocal: regional.amountLocal,
        currency: regional.currency,
        customerName,
        customerEmail,
        customerPhone,
        appBaseUrl: process.env.NEXT_PUBLIC_APP_URL || originUrl,
      });

      if (!paymobSession.success) {
        return NextResponse.json({ success: false, error: paymobSession.error }, { status: 400 });
      }

      const tx = await prisma.paymentTransaction.create({
        data: {
          transactionRef,
          userId: session.id,
          shipmentId: shipmentId || null,
          productOrderId: productOrderId || null,
          gateway: 'PAYMOB',
          amountUSD: targetUsd,
          currency: regional.currency,
          exchangeRate: regional.rate,
          amountLocal: regional.amountLocal,
          status: 'PENDING',
          paymobOrderId: paymobSession.paymobOrderId || null,
          paymobIntentionId: paymobSession.paymobIntentionId || null,
          paymobPaymentUrl: paymobSession.paymentUrl,
        },
      });

      return NextResponse.json({
        success: true,
        gateway: 'PAYMOB',
        isSimulated: paymobSession.isSimulated,
        paymentUrl: paymobSession.paymentUrl,
        transaction: tx,
      });
    }

    // Option 2: Bank Transfer / InstaPay / COD
    const tx = await prisma.paymentTransaction.create({
      data: {
        transactionRef,
        userId: session.id,
        shipmentId: shipmentId || null,
        productOrderId: productOrderId || null,
        gateway,
        amountUSD: targetUsd,
        currency: regional.currency,
        exchangeRate: regional.rate,
        amountLocal: regional.amountLocal,
        status: 'UNDER_REVIEW',
        receiptUrl: receiptUrl || null,
      },
    });

    if (shipmentId) {
      await prisma.shipment.update({
        where: { id: shipmentId },
        data: {
          paymentStatus: 'PENDING_REVIEW',
        },
      });
    }

    if (productOrderId) {
      await prisma.productOrder.update({
        where: { id: productOrderId },
        data: {
          paymentMethod: gateway,
          paymentStatus: 'PENDING_REVIEW',
          receiptFileUrl: receiptUrl || undefined,
        },
      });
    }

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'MANUAL_PAYMENT_SUBMITTED',
      entityType: 'PAYMENT',
      entityId: tx.id,
      summaryAr: `إرسال إشعار سداد (${gateway}) بقيمة $${targetUsd} (${regional.amountLocal} ${regional.currency}) للمراجعة`,
    });

    return NextResponse.json({
      success: true,
      gateway,
      transaction: tx,
      message: 'تم إرسال إيصال السداد بنجاح وجاري مراجعته من الإدارة المالية',
    });
  } catch (error: any) {
    console.error('Payment initiation error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'FINANCE']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const { transactionId, decision, reviewNotes } = body; // decision: 'APPROVE' | 'REJECT'

    const tx = await prisma.paymentTransaction.findUnique({
      where: { id: transactionId },
    });

    if (!tx) {
      return NextResponse.json({ success: false, error: 'المعاملة المالية غير موجودة' }, { status: 404 });
    }

    if (tx.status === 'PAID') {
      return NextResponse.json({ success: true, message: 'تم اعتماد هذه المعاملة مسبقاً', transaction: tx });
    }

    if (decision === 'APPROVE') {
      const updatedTx = await prisma.paymentTransaction.update({
        where: { id: tx.id },
        data: {
          status: 'PAID',
          reviewedBy: session.name,
          reviewNotes: reviewNotes || 'تمت المطابقة البنكية واعتماد الرصيد',
        },
      });

      if (tx.shipmentId) {
        const sh = await prisma.shipment.findUnique({ where: { id: tx.shipmentId } });
        if (sh) {
          const newPaid = sh.paidAmountUSD + tx.amountUSD;
          const newStatus = newPaid >= sh.totalAmountUSD ? 'PAID' : 'PARTIAL';
          await prisma.shipment.update({
            where: { id: sh.id },
            data: { paidAmountUSD: newPaid, paymentStatus: newStatus },
          });
        }
      }

      if (tx.productOrderId) {
        const ord = await prisma.productOrder.findUnique({ where: { id: tx.productOrderId } });
        if (ord) {
          const newPaid = ord.paidAmountUSD + tx.amountUSD;
          const newStatus = newPaid >= ord.totalAmountUSD ? 'PAID' : 'PARTIAL';
          await prisma.productOrder.update({
            where: { id: ord.id },
            data: {
              paidAmountUSD: newPaid,
              paymentStatus: newStatus,
              status: ord.status === 'PENDING' ? 'CONFIRMED' : ord.status,
            },
          });
        }
      }

      if (tx.userId) {
        await prisma.notification.create({
          data: {
            userId: tx.userId,
            title: `تم اعتماد دفعتك المالية (${tx.transactionRef}) ✅`,
            message: `اعتمدت الإدارة المالية مبلغ $${tx.amountUSD.toLocaleString()} USD بنجاح.`,
            link: '/portal',
            type: 'PAYMENT',
          },
        });
      }

      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'PAYMENT_APPROVED',
        entityType: 'PAYMENT',
        entityId: tx.id,
        summaryAr: `اعتماد معاملة السداد (${tx.transactionRef}) بقيمة $${tx.amountUSD} USD`,
      });

      return NextResponse.json({ success: true, transaction: updatedTx });
    }

    if (decision === 'REJECT') {
      const updatedTx = await prisma.paymentTransaction.update({
        where: { id: tx.id },
        data: {
          status: 'REJECTED',
          reviewedBy: session.name,
          reviewNotes: reviewNotes || 'تعذر مطابقة الإيصال البنكي',
        },
      });

      if (tx.userId) {
        await prisma.notification.create({
          data: {
            userId: tx.userId,
            title: `ملاحظة بخصوص إيصال الدفع (${tx.transactionRef})`,
            message: reviewNotes || 'يرجى مراجعة الإيصال المرفوع أو التواصل مع الإدارة المالية.',
            link: '/portal',
            type: 'PAYMENT',
          },
        });
      }

      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'PAYMENT_REJECTED',
        entityType: 'PAYMENT',
        entityId: tx.id,
        summaryAr: `رفض معاملة السداد (${tx.transactionRef}) — السبب: ${reviewNotes || 'غير مطابق'}`,
      });

      return NextResponse.json({ success: true, transaction: updatedTx });
    }

    return NextResponse.json({ success: false, error: 'قرار غير صالح' }, { status: 400 });
  } catch (error: any) {
    console.error('Error reviewing payment:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
