'use client';

import React from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';

export default function ContactPage() {
  const { tx } = useTranslation();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8 pb-28 sm:pb-16 text-white">
      <div className="rim-lit-card rounded-3xl p-7 sm:p-10 text-center space-y-3">
        <h1 className="text-2xl sm:text-4xl font-black">
          {tx('تواصل معنا ومكاتبنا الإقليمية', 'Contact Us & Regional Hubs')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto">
          {tx(
            'فريق التشغيل وخدمة العملاء جاهز للرد على استفسارات الشحن البحري، التخليص الجمركي، وطلبات توريد المصانع.',
            'Our operations and sourcing teams are ready to assist with ocean freight, customs clearance, and factory orders.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          { code: 'CN' as const, city: tx('الصين — مستودع إيوو / نينغبو', 'China — Yiwu / Ningbo Hub'), addr: tx('المنطقة الصناعية لوجستيك، إيوو، تشجيانغ', 'International Trade Logistics District, Yiwu, Zhejiang'), phone: '+86 138 0000 0001' },
          { code: 'EG' as const, city: tx('مصر — المقر الرئيسي القاهرة', 'Egypt — Cairo HQ'), addr: tx('مدينة نصر / العاشر من رمضان — المنطقة الصناعية', 'Nasr City / 10th of Ramadan Industrial Zone'), phone: '+20 100 000 0001' },
          { code: 'SA' as const, city: tx('السعودية — الرياض وميناء جدة', 'Saudi Arabia — Riyadh & Jeddah'), addr: tx('مركز الأعمال اللوجستي، جدة / الرياض', 'Logistics Business Center, Jeddah / Riyadh'), phone: '+966 50 000 0001' },
          { code: 'AE' as const, city: tx('الإمارات — دبي وميناء جبل علي', 'UAE — Dubai & Jebel Ali'), addr: tx('المنطقة الحرة جبل علي، دبي', 'Jebel Ali Free Zone (JAFZA), Dubai'), phone: '+971 50 000 0001' },
        ].map((hub) => (
          <div key={hub.code} className="rim-lit-card rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <CountryFlag code={hub.code} className="w-6 h-4" />
              <h3 className="text-sm font-black text-white">{hub.city}</h3>
            </div>
            <p className="text-xs text-slate-300 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gold-400 shrink-0" />
              <span>{hub.addr}</span>
            </p>
            <p className="text-xs text-sky-200 font-mono flex items-center gap-2 ltr-num">
              <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{hub.phone}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="rim-lit-card rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-gold-400" />
            <span className="font-mono ltr-num">info@vision-shipping.com</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-sky-300" />
            <span>{tx('ساعات العمل: يومياً 9:00 صباحاً – 9:00 مساءً', 'Working Hours: Daily 9:00 AM – 9:00 PM')}</span>
          </div>
        </div>
        <a
          href="https://wa.me/201000000001"
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-navy-950 font-black text-xs flex items-center gap-2 shadow-lg"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{tx('تواصل فوري عبر واتساب', 'Chat on WhatsApp')}</span>
        </a>
      </div>
    </div>
  );
}
