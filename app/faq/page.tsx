'use client';

import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export default function FaqPage() {
  const { tx } = useTranslation();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = [
    {
      q: tx('ما هي مدة الشحن البحري من الصين إلى مصر والسعودية والإمارات؟', 'How long does sea freight take from China to Egypt, Saudi Arabia & UAE?'),
      a: tx('تستغرق الرحلة عادةً من 12 إلى 15 يوماً للإمارات، ومن 14 إلى 18 يوماً لجدة، ومن 16 إلى 22 يوماً لموانئ السخنة والإسكندرية حسب جدول الخط الملاحي.', 'Typical transit takes 12–15 days to UAE, 14–18 days to Jeddah, and 16–22 days to Sokhna/Alexandria depending on carrier sailing schedules.'),
    },
    {
      q: tx('هل يشمل السعر التخليص الجمركي والتوصيل لباب المخزن؟', 'Does the quote include customs clearance and doorstep delivery?'),
      a: tx('نوضح لك في عرض السعر الرسمي كل بند على حدة: النولون البحري، مصاريف الصين، مصاريف الميناء والتخليص، وخيار التوصيل الداخلي لباب مخزنك.', 'Our official quote itemizes sea freight, origin fees, destination clearance, and optional last-mile delivery to your warehouse.'),
    },
    {
      q: tx('كيف يعمل نظام الـ 11 مرحلة لتتبع الشحنات؟', 'How does the 11-stage shipment tracking system work?'),
      a: tx('توثق فرق العمليات كل خطوة من استلام طلبك وفحص الكراتين بالصين وتعبئة الحاوية والإبحار وحتى الإفراج الجمركي والتسليم مع صور ومستندات لكل مرحلة.', 'Our operations desk logs every milestone from China warehouse receipt and inspection photos to ocean sailing, customs clearance, and final handover.'),
    },
    {
      q: tx('ما الفرق بين الشراء من المخزون المحلي والاستيراد من المصنع في VISION MARKET؟', 'What is the difference between Local Stock and China Factory Import?'),
      a: tx('المخزون المحلي متاح للتسليم خلال 24–72 ساعة داخل مصر أو السعودية أو الإمارات، بينما الاستيراد المباشر من المصنع يمنحك أسعار جملة أقل ويُنشئ لك تلقائياً شحنة بحرية برقم تتبع مستقل.', 'Local Stock ships within 1–3 days from regional warehouses; China Factory Import unlocks lower factory-direct pricing and automatically creates a tracked sea shipment.'),
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6 pb-28 sm:pb-16 text-white">
      <div className="rim-lit-card rounded-3xl p-7 text-center space-y-2">
        <HelpCircle className="w-10 h-10 text-gold-400 mx-auto" />
        <h1 className="text-2xl sm:text-3xl font-black">{tx('الأسئلة الشائعة', 'Frequently Asked Questions')}</h1>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={idx} className="rim-lit-card rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                className="w-full p-5 flex items-center justify-between gap-3 text-start font-black text-sm text-white"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-4 h-4 text-gold-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <div className="px-5 pb-5 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-sky-400/15 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
