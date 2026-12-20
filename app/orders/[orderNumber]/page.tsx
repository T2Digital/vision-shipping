'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Printer,
  Ship,
  Truck,
  Package,
  CreditCard,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export default function OrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const { tx, lang, isRTL } = useTranslation();
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const id = params?.orderNumber;
    if (!id) return;
    fetch(`/api/orders/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.order) {
          setOrder(data.order);
        } else {
          setErrorMsg(data.error || tx('تعذر تحميل تفاصيل الطلب', 'Could not load order'));
        }
      })
      .catch(() => setErrorMsg(tx('خطأ في الاتصال بالخادم', 'Network error')))
      .finally(() => setLoading(false));
  }, [params?.orderNumber]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14">
        <div className="h-72 rounded-3xl rim-lit-card animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="rim-lit-card rounded-3xl p-8 text-white space-y-4">
          <Package className="w-12 h-12 text-gold-400 mx-auto" />
          <h1 className="text-xl font-black">{errorMsg || tx('الطلب غير موجود', 'Order not found')}</h1>
          <Link
            href="/portal"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs"
          >
            <BackArrow className="w-4 h-4" />
            <span>{tx('العودة لبوابتي', 'Back to Portal')}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-10 space-y-6 pb-28 sm:pb-14 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/portal" className="text-xs font-bold text-slate-300 hover:text-gold-300 flex items-center gap-1.5">
          <BackArrow className="w-4 h-4" />
          <span>{tx('العودة لبوابتي', 'Back to Portal')}</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl rim-lit-capsule text-gold-300 hover:border-gold-400 text-xs font-black flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          <span>{tx('طباعة الفاتورة PDF', 'Print Invoice PDF')}</span>
        </button>
      </div>

      <div className="rim-lit-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-400/20 pb-5">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-gold-300">
              {tx('فاتورة وتفاصيل طلب التوريد', 'Supply Order & Commercial Invoice')}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black font-mono ltr-num">{order.orderNumber}</h1>
            <p className="text-xs text-slate-300">
              {order.clientName} • <span className="ltr-num">{order.clientPhone}</span>
            </p>
          </div>
          <div className="text-end space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-black">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{order.status}</span>
            </span>
            <div className="text-[11px] text-slate-400 font-mono ltr-num">
              {new Date(order.createdAt).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="space-y-3">
          <h2 className="text-sm font-black text-gold-300">{tx('المنتجات المطلوبة', 'Order Items')}</h2>
          <div className="divide-y divide-sky-400/15 border border-sky-400/20 rounded-2xl overflow-hidden bg-[#041028]/70">
            {(order.items || []).map((item: any) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <Link
                    href={item.product?.sku ? `/market/${encodeURIComponent(item.product.sku)}` : '/market'}
                    className="font-black text-white hover:text-gold-300"
                  >
                    {lang === 'ar' ? item.product?.titleAr : item.product?.titleEn || item.product?.titleAr}
                  </Link>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {item.quantity} × <span className="font-mono ltr-num">${item.unitPriceUSD}</span>
                  </div>
                </div>
                <strong className="font-mono text-gold-300 text-sm ltr-num">
                  ${(item.totalPriceUSD || item.quantity * item.unitPriceUSD).toLocaleString()}
                </strong>
              </div>
            ))}
          </div>
        </div>

        {/* Shipping & Payment Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#041028]/75 border border-sky-400/20 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 font-black text-sky-300">
              <Truck className="w-4 h-4" />
              <span>{tx('التسليم والشحن', 'Delivery & Shipping')}</span>
            </div>
            <p className="text-slate-200">{order.city} — {order.deliveryAddress}</p>
            {order.linkedShipment && (
              <Link
                href={`/track?number=${encodeURIComponent(order.linkedShipment.trackingNumber)}`}
                className="inline-flex items-center gap-1.5 text-gold-300 hover:underline font-bold pt-1"
              >
                <Ship className="w-3.5 h-3.5" />
                <span>
                  {tx('تتبع الشحنة البحرية:', 'Track Sea Shipment:')}{' '}
                  <span className="font-mono ltr-num">{order.linkedShipment.trackingNumber}</span>
                </span>
              </Link>
            )}
          </div>

          <div className="bg-[#041028]/75 border border-sky-400/20 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 font-black text-emerald-300">
              <CreditCard className="w-4 h-4" />
              <span>{tx('ملخص السداد', 'Payment Summary')}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>{tx('حالة السداد', 'Payment Status')}</span>
              <strong className="text-white">{order.paymentStatus}</strong>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>{tx('الإجمالي بالدولار', 'Total (USD)')}</span>
              <strong className="font-mono text-gold-300 ltr-num">
                ${Number(order.totalAmountUSD || 0).toLocaleString()}
              </strong>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>{tx('المدفوع', 'Paid')}</span>
              <strong className="font-mono text-emerald-300 ltr-num">
                ${Number(order.paidAmountUSD || 0).toLocaleString()}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
