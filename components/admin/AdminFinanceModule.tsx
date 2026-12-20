'use client';

import React from 'react';
import { Eye } from 'lucide-react';

interface AdminFinanceModuleProps {
  transactions: any[];
  onPreviewReceipt: (url: string) => void;
  onReviewTransaction: (id: string, action: 'APPROVE' | 'REJECT') => void;
}

export default function AdminFinanceModule({
  transactions,
  onPreviewReceipt,
  onReviewTransaction,
}: AdminFinanceModuleProps) {
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-black text-white">
        الإدارة المالية واعتماد إيصالات التحويل و Paymob
      </h1>

      <div className="space-y-3">
        {transactions.map((tx) => (
          <div
            key={tx.id}
            className="rim-lit-card p-5 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-black text-sm text-gold-300 ltr-num">
                  {tx.transactionRef}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-200 text-xs font-bold">
                  {tx.gateway}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    tx.status === 'PAID'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : tx.status === 'UNDER_REVIEW'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {tx.status}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                المبلغ: <strong className="text-white ltr-num">${tx.amountUSD} USD</strong> ({tx.amountLocal?.toLocaleString()}{' '}
                {tx.currency}) • العميل: {tx.user?.name || 'عميل'}
                {tx.shipment && ` • شحنة: ${tx.shipment.trackingNumber}`}
                {tx.productOrder && ` • طلب متجر: ${tx.productOrder.orderNumber}`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {tx.receiptUrl && (
                <button
                  type="button"
                  onClick={() => onPreviewReceipt(tx.receiptUrl)}
                  className="py-2 px-3 rounded-xl rim-lit-capsule text-sky-100 text-xs font-bold flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>معاينة الإيصال</span>
                </button>
              )}

              {tx.status === 'UNDER_REVIEW' && (
                <>
                  <button
                    type="button"
                    onClick={() => onReviewTransaction(tx.id, 'APPROVE')}
                    className="py-2 px-4 rounded-xl bg-emerald-600 text-white text-xs font-black"
                  >
                    اعتماد وقيد الرصيد ✓
                  </button>
                  <button
                    type="button"
                    onClick={() => onReviewTransaction(tx.id, 'REJECT')}
                    className="py-2 px-3 rounded-xl bg-red-500/20 text-red-300 border border-red-400/40 text-xs font-bold"
                  >
                    رفض
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {transactions.length === 0 && (
          <div className="rim-lit-card p-10 rounded-3xl text-center text-xs text-slate-300 font-bold">
            لا توجد معاملات أو إيصالات مرفوعة حالياً
          </div>
        )}
      </div>
    </div>
  );
}
