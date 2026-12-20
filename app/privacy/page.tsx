'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export default function PrivacyPage() {
  const { tx } = useTranslation();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6 pb-28 sm:pb-16 text-white">
      <div className="rim-lit-card rounded-3xl p-7 sm:p-9 space-y-5">
        <div className="flex items-center gap-3 border-b border-sky-400/20 pb-4">
          <ShieldCheck className="w-7 h-7 text-emerald-400 shrink-0" />
          <h1 className="text-xl sm:text-2xl font-black">
            {tx('سياسة الخصوصية وحماية البيانات', 'Privacy & Data Protection Policy')}
          </h1>
        </div>
        <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p>{tx('1. نلتزم بحماية بيانات التجار والشركات والمستندات المرفوعة (الفواتير، البوالص، صور الفحص) وعدم مشاركتها إلا مع الجهات الملاحية والجمركية اللازمة لتنفيذ الشحنة.', '1. We protect merchant data and uploaded shipping documents (invoices, bills of lading, inspection photos) and share them solely with required carriers and customs authorities.')}</p>
          <p>{tx('2. تُشفَّر كلمات المرور باستخدام bcrypt وتُدار الجلسات عبر ملفات تعريف ارتباط محمية (HttpOnly JWT Cookies) مع صلاحيات وصول محددة لكل دور وظيفي.', '2. Passwords are hashed with bcrypt and sessions use signed HttpOnly JWT cookies with strict role-based access control.')}</p>
          <p>{tx('3. لا تقوم المنصة بتخزين بيانات البطاقات البنكية؛ وتتم معالجة المدفوعات الإلكترونية عبر بوابات معتمدة ومشفّرة (Paymob).', '3. We do not store card numbers; electronic payments are processed through PCI-compliant gateways (Paymob).')}</p>
          <p>{tx('4. يمكنك في أي وقت طلب تحديث أو حذف بيانات حسابك عبر التواصل معنا على info@vision-shipping.com.', '4. You may request account updates or deletion anytime by contacting info@vision-shipping.com.')}</p>
        </div>
      </div>
    </div>
  );
}
