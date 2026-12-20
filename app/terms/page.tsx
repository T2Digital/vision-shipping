'use client';

import React from 'react';
import { FileText } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export default function TermsPage() {
  const { tx } = useTranslation();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6 pb-28 sm:pb-16 text-white">
      <div className="rim-lit-card rounded-3xl p-7 sm:p-9 space-y-5">
        <div className="flex items-center gap-3 border-b border-sky-400/20 pb-4">
          <FileText className="w-7 h-7 text-gold-400 shrink-0" />
          <h1 className="text-xl sm:text-2xl font-black">
            {tx('الشروط والأحكام', 'Terms & Conditions')}
          </h1>
        </div>
        <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p>{tx('1. تخضع جميع طلبات الشحن البحري (FCL/LCL) للمراجعة اليدوية من إدارة التسعير قبل اعتماد السعر النهائي وإصدار رقم الشحنة الرسمي.', '1. All sea freight quote requests (FCL/LCL) undergo manual pricing review before final confirmation and shipment number issuance.')}</p>
          <p>{tx('2. يلتزم العميل بتقديم بيانات صحيحة عن نوع البضاعة والأوزان والمستندات الجمركية (ACID / SABER / الفاتورة التجارية) ومطابقتها لقوانين بلد الوصول.', '2. Clients must provide accurate cargo descriptions, weights, and customs documentation (ACID / SABER / Commercial Invoice) complying with destination regulations.')}</p>
          <p>{tx('3. أسعار الاستيراد المباشر من المصانع في متجر VISION MARKET تقديرية لحين تأكيد جدول الإبحار وأبعاد التعبئة النهائية عند الاستلام.', '3. Landed prices for China Factory Direct orders are indicative until final packing dimensions and carrier schedules are confirmed at receipt.')}</p>
          <p>{tx('4. تخضع مدفوعات البطاقات والتحويلات البنكية لبنود التحقق المالي ولا يتم الإفراج الجمركي إلا بعد استكمال المستحقات المتفق عليها.', '4. Electronic and bank transfer payments are subject to financial verification prior to final cargo release.')}</p>
        </div>
      </div>
    </div>
  );
}
