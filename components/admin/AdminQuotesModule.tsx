'use client';

import React from 'react';
import { MessageSquare } from 'lucide-react';
import { generateWhatsAppLink, buildWhatsAppMessage } from '@/lib/communication';

interface AdminQuotesModuleProps {
  quotes: any[];
  role: string;
  onEditQuote: (q: any) => void;
  onReload: (role: string) => void;
  toast: (title: string, msg?: string, type?: any) => void;
}

export default function AdminQuotesModule({
  quotes,
  role,
  onEditQuote,
  onReload,
  toast,
}: AdminQuotesModuleProps) {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-white">
        مكتب التسعير وطلبات الشحن البحري ({quotes.length})
      </h1>
      {quotes.map((q) => (
        <div
          key={q.id}
          className="rim-lit-card p-6 rounded-3xl space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/20 pb-3">
            <div>
              <span className="font-mono font-black text-sm text-gold-300 ltr-num">
                {q.requestNumber}
              </span>
              <span className="text-xs text-slate-300 block">
                العميل: <strong className="text-white">{q.clientName}</strong> ({q.clientPhone}) • ماركة:{' '}
                {q.user?.shippingMark || 'عام'}
              </span>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-500/20 border border-amber-400/40 text-amber-300">
              {q.status} {q.quotedPriceUSD ? `• $${q.quotedPriceUSD}` : ''}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block">المسار:</span>
              <strong className="text-white">
                {q.supplierCity} ➔ {q.destinationPort} ({q.destinationCountry})
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block">النوع:</span>
              <strong className="text-white">{q.shippingType}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">الحجم والوزن:</span>
              <strong className="text-white ltr-num">
                {q.volumeCBM || '-'} CBM • {q.grossWeight || '-'} كجم
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block">البضاعة:</span>
              <strong className="text-white">{q.cargoType}</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => onEditQuote(q)}
              className="py-2 px-4 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs"
            >
              {q.quotedPriceUSD ? 'تعديل عرض السعر' : 'إصدار عرض سعر رسمي'}
            </button>

            {q.status === 'QUOTED' && !q.shipment && (
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch(`/api/quotes/${q.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'ACCEPT_QUOTE' }),
                  });
                  if (res.ok) {
                    toast('تم تحويل العرض لشحنة مؤكدة!', '', 'success');
                    onReload(role);
                  }
                }}
                className="py-2 px-4 rounded-xl bg-emerald-600 text-white font-black text-xs"
              >
                تحويل فوري لشحنة (11 مرحلة)
              </button>
            )}

            <a
              href={generateWhatsAppLink(
                q.clientPhone,
                buildWhatsAppMessage('QUOTE', {
                  clientName: q.clientName,
                  requestNumber: q.requestNumber,
                  totalUSD: q.quotedPriceUSD || 0,
                  transitDays: q.estimatedTransitDays,
                })
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-4 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 font-bold text-xs flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>مراسلة واتساب مباشر</span>
            </a>

            <a
              href={`/quotes/${encodeURIComponent(q.id)}/print`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-4 rounded-xl rim-lit-capsule text-sky-100 hover:border-gold-400 font-bold text-xs"
            >
              طباعة عرض السعر PDF
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
