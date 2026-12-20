'use client';

import React from 'react';
import Link from 'next/link';
import { Award, Globe2, ShieldCheck, Ship, Users } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';

export default function AboutPage() {
  const { tx } = useTranslation();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8 pb-28 sm:pb-16 text-white">
      <div className="rim-lit-card rounded-3xl p-7 sm:p-10 text-center space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-400/15 border border-gold-400/40 text-gold-300 text-xs font-black">
          <Award className="w-3.5 h-3.5" />
          <span>{tx('عن شركة VISION SHIPPING & TRADE', 'About VISION SHIPPING & TRADE')}</span>
        </span>
        <h1 className="text-2xl sm:text-4xl font-black">
          {tx('شريكك الموثوق بين مصانع الصين وأسواق الشرق الأوسط', 'Your Trusted Bridge Between China Factories & MENA Markets')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl mx-auto">
          {tx(
            'نحن منصة رقمية ولوجستية متكاملة تجمع بين الشحن البحري الدولي (FCL/LCL)، التخليص الجمركي المعتمد (ACID / SABER)، التوصيل الداخلي لباب المخزن، والتوريد المباشر من مصانع الصين المتعاقدة في إيوو ونينغبو وكوانزو وشينزن.',
            'We are an integrated digital logistics and sourcing platform uniting FCL/LCL ocean freight, certified customs clearance (ACID / SABER), doorstep last-mile delivery, and direct factory procurement across Yiwu, Ningbo, Guangzhou, and Shenzhen.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Ship, title: tx('شحن بحري موثّق', '11-Stage Tracked Freight'), desc: tx('تتبع كامل عبر 11 مرحلة منذ استلام الكراتين وحتى باب مخزنك.', 'Full milestone visibility from factory pickup to doorstep.') },
          { icon: ShieldCheck, title: tx('فحص وجودة 100%', '100% QC Inspection'), desc: tx('فحص وتصوير البضاعة في مستودعاتنا بالصين قبل إغلاق الحاوية.', 'Physical inspection & photo reports before container sealing.') },
          { icon: Users, title: tx('دعم إقليمي متخصص', 'Dedicated Regional Desks'), desc: tx('فرق تشغيل في الصين ومصر والسعودية والإمارات على مدار الساعة.', 'Operations teams across China, Egypt, Saudi Arabia & UAE.') },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className="rim-lit-card rounded-3xl p-6 space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-gold-400">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black text-white">{item.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="rim-lit-card rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-black text-emerald-300">
            <Globe2 className="w-4 h-4" />
            <span>{tx('نغطي الممرات التجارية الرئيسية', 'Serving Major Trade Corridors')}</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-200 pt-1">
            <span className="inline-flex items-center gap-1.5"><CountryFlag code="CN" /> {tx('الصين', 'China')}</span>
            <span>➔</span>
            <span className="inline-flex items-center gap-1.5"><CountryFlag code="EG" /> {tx('مصر', 'Egypt')}</span>
            <span className="inline-flex items-center gap-1.5"><CountryFlag code="SA" /> {tx('السعودية', 'Saudi Arabia')}</span>
            <span className="inline-flex items-center gap-1.5"><CountryFlag code="AE" /> {tx('الإمارات', 'UAE')}</span>
          </div>
        </div>
        <Link
          href="/quote"
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs shadow-gold-glow"
        >
          {tx('اطلب عرض سعر شحنتك الآن', 'Request a Freight Quote')}
        </Link>
      </div>
    </div>
  );
}
