'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, ArrowLeft, Printer, ShieldCheck, Ship } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import VisionShipLogo from '@/components/ui/VisionShipLogo';
import ShareWhatsAppButton from '@/components/ui/ShareWhatsAppButton';

export default function QuotePrintPage() {
  const params = useParams<{ id: string }>();
  const { tx, isRTL } = useTranslation();
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const [quote, setQuote] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const id = params?.id;
    if (!id) return;
    fetch(`/api/quotes/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.quote) setQuote(data.quote);
        else setErrorMsg(data.error || tx('تعذر تحميل عرض السعر', 'Quote not found'));
      })
      .catch(() => setErrorMsg(tx('خطأ في الاتصال', 'Connection error')))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sky-200 font-bold">
        {tx('جاري تجهيز عرض السعر الرسمي...', 'Preparing official quotation...')}
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center text-white">
        <div className="rim-lit-card rounded-3xl p-8 space-y-4">
          <h1 className="text-xl font-black">{errorMsg || tx('عرض السعر غير موجود', 'Quote not found')}</h1>
          <Link href="/portal" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-400 text-navy-950 font-black text-xs">
            <BackArrow className="w-4 h-4" />
            <span>{tx('العودة لبوابتي', 'Back to Portal')}</span>
          </Link>
        </div>
      </div>
    );
  }

  const lines = [
    { label: tx('النولون البحري الدولي (Sea Freight)', 'International Sea Freight'), val: quote.seaFreightCost || 0 },
    { label: tx('مصاريف المنشأ والتجميع بالصين (Origin Charges)', 'China Origin & Consolidation'), val: quote.originCharges || 0 },
    { label: tx('مصاريف ميناء الوصول والتخليص (Destination Charges)', 'Destination Port & Clearance'), val: quote.destCharges || 0 },
    { label: tx('النقل الداخلي لباب المخزن (Domestic Delivery)', 'Doorstep Domestic Delivery'), val: quote.domesticDeliveryCost || 0 },
    { label: tx('خدمات إضافية (فحص / تأمين / تغليف)', 'Inspection / Insurance / Extras'), val: quote.extraServicesCost || 0 },
  ].filter((l) => l.val > 0);

  const totalUSD = quote.quotedPriceUSD || lines.reduce((a, b) => a + b.val, 0);
  const validUntil = new Date(
    (quote.quotedAt ? new Date(quote.quotedAt).getTime() : Date.now()) + 7 * 86400000
  ).toLocaleDateString();

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 pb-20 space-y-5">
      {/* Action Bar (Hidden when printing PDF) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/portal" className="text-xs font-bold text-slate-200 hover:text-gold-300 flex items-center gap-1.5">
          <BackArrow className="w-4 h-4" />
          <span>{tx('العودة', 'Back')}</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ShareWhatsAppButton
            title={`VISION SHIPPING Quote ${quote.requestNumber}`}
            message={`عرض سعر شحن بحري رسمي من VISION SHIPPING — رقم المرجع: ${quote.requestNumber} | الإجمالي: $${totalUSD.toLocaleString()} USD`}
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs flex items-center gap-2 shadow-gold-glow"
          >
            <Printer className="w-4 h-4" />
            <span>{tx('حفظ / طباعة عرض السعر PDF', 'Save / Print Quotation PDF')}</span>
          </button>
        </div>
      </div>

      {/* Crisp Pure-White Printable Official Quotation Paper */}
      <div className="thermal-paper-modal bg-white text-slate-900 rounded-3xl p-7 sm:p-10 shadow-2xl border-2 border-gold-400 space-y-6">
        {/* Letterhead */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#030B1E] flex items-center justify-center p-1.5">
              <VisionShipLogo className="w-full h-full" />
            </div>
            <div>
              <div dir="ltr" className="text-xl font-black text-[#030B1E] tracking-tight">
                VISION <span className="text-amber-600">SHIPPING</span>
              </div>
              <p className="text-[11px] font-bold text-slate-500">
                {tx('عرض سعر شحن بحري رسمي • الصين ➔ الشرق الأوسط', 'Official Maritime Freight Quotation')}
              </p>
            </div>
          </div>

          <div className="text-end text-xs space-y-0.5">
            <div className="font-mono font-black text-base text-[#030B1E] ltr-num">
              {quote.requestNumber}
            </div>
            <div className="text-slate-500">
              {tx('تاريخ الإصدار:', 'Issued:')}{' '}
              <span className="ltr-num font-mono">
                {new Date(quote.quotedAt || quote.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="text-amber-700 font-bold">
              {tx('صالح حتى:', 'Valid Until:')}{' '}
              <span className="ltr-num font-mono">{validUntil}</span>
            </div>
          </div>
        </div>

        {/* Client & Cargo Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-400 uppercase block">
              {tx('بيانات العميل / المستورد', 'Client / Consignee')}
            </span>
            <div className="font-black text-sm text-[#030B1E]">{quote.clientName}</div>
            <div className="text-slate-600 font-mono ltr-num">{quote.clientPhone}</div>
            {quote.clientEmail && <div className="text-slate-600">{quote.clientEmail}</div>}
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-400 uppercase block">
              {tx('تفاصيل المسار والشحنة', 'Route & Cargo Details')}
            </span>
            <div className="font-black text-[#030B1E] flex items-center gap-1.5">
              <Ship className="w-3.5 h-3.5 text-amber-600" />
              <span>{quote.supplierCity} ➔ {quote.destinationPort}</span>
            </div>
            <div className="text-slate-600">
              {quote.shippingType} • {quote.volumeCBM || '-'} CBM • {quote.grossWeight || '-'} KG
            </div>
            <div className="text-slate-600">{quote.cargoType}</div>
          </div>
        </div>

        {/* Itemized Pricing Table */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-[#030B1E] text-white">
              <tr>
                <th className="py-3 px-4 text-start font-black">{tx('البند / الخدمة', 'Cost Item / Service')}</th>
                <th className="py-3 px-4 text-end font-black">{tx('المبلغ (USD)', 'Amount (USD)')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {lines.length > 0 ? (
                lines.map((line, i) => (
                  <tr key={i}>
                    <td className="py-3 px-4 font-bold text-slate-700">{line.label}</td>
                    <td className="py-3 px-4 text-end font-mono font-black text-[#030B1E] ltr-num">
                      ${line.val.toLocaleString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="py-3 px-4 font-bold text-slate-700">
                    {tx('إجمالي تكلفة الشحن البحري الشاملة', 'All-In Freight Quotation')}
                  </td>
                  <td className="py-3 px-4 text-end font-mono font-black text-[#030B1E] ltr-num">
                    ${totalUSD.toLocaleString()}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-amber-50 border-t-2 border-amber-400">
              <tr>
                <td className="py-3.5 px-4 font-black text-sm text-[#030B1E]">
                  {tx('الإجمالي النهائي المعتمد (USD)', 'Grand Total (USD)')}
                </td>
                <td className="py-3.5 px-4 text-end font-mono font-black text-xl text-amber-700 ltr-num">
                  ${totalUSD.toLocaleString()} USD
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Transit & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <strong className="text-[#030B1E] block mb-0.5">{tx('مدة الإبحار التقديرية:', 'Estimated Transit:')}</strong>
            <span>{quote.estimatedTransitDays || tx('18 - 25 يوم بحري', '18 - 25 days')}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <strong className="text-[#030B1E] block mb-0.5">{tx('ملاحظات العرض:', 'Notes & Conditions:')}</strong>
            <span>{quote.quoteNotes || tx('السعر خاضع لتوافر الحجز وجدول الخط الملاحي.', 'Subject to vessel space availability.')}</span>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5 font-bold text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            <span>{tx('مستند رسمي صادر من منظومة VISION SHIPPING', 'Official VISION SHIPPING Quotation')}</span>
          </span>
          <span dir="ltr" className="font-mono">+20 100 000 0001 • info@vision-shipping.com</span>
        </div>
      </div>
    </div>
  );
}
