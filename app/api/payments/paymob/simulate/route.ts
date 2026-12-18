import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSettingsMap } from '@/lib/settings';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// Safe Sandbox Payment Confirmation for TEST mode when live merchant keys aren't filled yet
export async function GET(request: Request) {
  try {
    const settings = await getSettingsMap(true);
    if (settings.paymob_mode !== 'TEST') {
      return NextResponse.json({ success: false, error: 'Simulation only allowed in TEST mode' }, { status: 403 });
    }

    const { searchParams, origin } = new URL(request.url);
    const ref = searchParams.get('ref') || '';
    const confirm = searchParams.get('confirm');

    const tx = await prisma.paymentTransaction.findUnique({
      where: { transactionRef: ref },
    });

    if (!tx) {
      return NextResponse.json({ success: false, error: 'Transaction not found' }, { status: 404 });
    }

    if (confirm === '1') {
      if (tx.status !== 'PAID') {
        await prisma.paymentTransaction.update({
          where: { id: tx.id },
          data: {
            status: 'PAID',
            paymobTransactionId: `TEST_TX_${Date.now()}`,
            reviewedBy: 'PAYMOB_SANDBOX',
            reviewNotes: 'سداد تجريبي ناجح عبر محاكي Paymob (وضع TEST)',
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

        await recordAuditLog({
          actorName: 'Paymob Test Sandbox',
          actorRole: 'SYSTEM',
          action: 'PAYMOB_SANDBOX_PAID',
          entityType: 'PAYMENT',
          entityId: tx.id,
          summaryAr: `اعتماد دفع تجريبي عبر Paymob Sandbox (${tx.transactionRef}) بقيمة ${tx.amountLocal} ${tx.currency}`,
        });
      }

      return NextResponse.redirect(`${origin}/portal?paid=${encodeURIComponent(ref)}`);
    }

    // Render clean bilingual Paymob Sandbox Checkout screen
    const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>بوابة الدفع الإلكتروني Paymob (وضع الاختبار) | VISION SHIPPING</title>
  <style>
    body { margin:0; font-family: system-ui, sans-serif; background:#0A1D37; color:#fff; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:16px; }
    .card { background:#fff; color:#0F172A; max-width:420px; width:100%; border-radius:24px; padding:28px; box-shadow:0 25px 50px rgba(0,0,0,0.35); }
    .badge { background:#DBEAFE; color:#1D4ED8; padding:4px 12px; border-radius:99px; font-size:12px; font-weight:700; display:inline-block; margin-bottom:12px; }
    .amount { font-size:32px; font-weight:900; color:#0A1D37; margin:12px 0; }
    .row { display:flex; justify-content:space-between; font-size:13px; color:#475569; padding:8px 0; border-bottom:1px solid #F1F5F9; }
    .btn { display:block; width:100%; text-align:center; background:linear-gradient(90deg,#D4AF37,#F59E0B); color:#0A1D37; font-weight:900; padding:14px; border-radius:14px; text-decoration:none; margin-top:20px; font-size:15px; }
    .cancel { display:block; text-align:center; color:#64748B; font-size:12px; margin-top:12px; text-decoration:none; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">Paymob Secure Checkout • TEST MODE</span>
    <h2 style="margin:0;font-size:20px;">سداد مستحقات VISION SHIPPING</h2>
    <div class="amount">${tx.amountLocal.toLocaleString()} ${tx.currency}</div>
    <div class="row"><span>رقم المرجع:</span><strong>${tx.transactionRef}</strong></div>
    <div class="row"><span>المعادل بالدولار:</span><strong>$${tx.amountUSD.toLocaleString()} USD</strong></div>
    <div class="row"><span>وسائل الدفع:</span><strong>Visa / MasterCard / Meeza / Apple Pay</strong></div>
    <a class="btn" href="/api/payments/paymob/simulate?ref=${encodeURIComponent(tx.transactionRef)}&confirm=1">تأكيد وإتمام السداد التجريبي الآن ➔</a>
    <a class="cancel" href="/portal">إلغاء والعودة لبوابة العميل</a>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
