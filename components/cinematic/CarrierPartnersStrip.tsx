'use client';

import React from 'react';
import { Trophy, Globe2, Ship, Warehouse } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export default function CarrierPartnersStrip() {
  const { tx } = useTranslation();

  const stats = [
    {
      num: '+15',
      label: tx('عام من الخبرة', 'Years of Expertise', '15+ 年行业经验'),
      icon: Trophy,
    },
    {
      num: '+50',
      label: tx('ميناء ومركز دولي', 'Global Port Hubs', '50+ 全球港口枢纽'),
      icon: Globe2,
    },
    {
      num: '+12,000',
      label: tx('شحنة سنوياً', 'Shipments Annually', '12,000+ 年运单量'),
      icon: Ship,
    },
    {
      num: '+5,000',
      label: tx('عميل وتاجر سعيد', 'Satisfied Importers', '5,000+ 合作进口商'),
      icon: Warehouse,
    },
  ];

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pt-3">
      {/* 1. Rim-Lit Authority & Scale Stats Capsule */}
      <div className="rim-lit-capsule rounded-3xl px-5 py-5 sm:px-8 sm:py-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 items-center gap-5 lg:gap-4">
          {stats.map((st, idx) => {
            const Icon = st.icon;
            return (
              <div
                key={idx}
                className={`flex items-center justify-center lg:justify-start gap-3.5 ${
                  idx < 3 ? 'lg:border-e lg:border-sky-400/15 lg:pe-4' : ''
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-gold-400/20 via-amber-500/10 to-transparent border border-gold-400/40 flex items-center justify-center text-gold-400 shadow-[0_0_20px_rgba(229,193,88,0.2)] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white font-mono leading-none ltr-num">
                    {st.num}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-300 font-semibold mt-1">
                    {st.label}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Signature Golden Arched Trust Seal */}
          <div className="col-span-2 lg:col-span-1 flex flex-col items-center justify-center text-center lg:border-s lg:border-sky-400/15 lg:ps-4">
            <span className="text-sm sm:text-base font-black gold-foil-text leading-snug">
              {tx(
                'شريكك الموثوق في عالم الشحن',
                'Your Trusted Global Freight Partner',
                '值得信赖的国际海运伙伴'
              )}
            </span>
            <svg viewBox="0 0 180 14" className="w-36 h-3 mt-1" fill="none" aria-hidden="true">
              <path
                d="M4 11C56 2 124 2 176 11"
                stroke="url(#trustArcGrad)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <defs>
                <linearGradient id="trustArcGrad" x1="4" y1="7" x2="176" y2="7" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E5C158" stopOpacity="0.1" />
                  <stop offset="50%" stopColor="#FFF2B2" />
                  <stop offset="100%" stopColor="#E5C158" stopOpacity="0.1" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>
      </div>

      {/* 2. Global Shipping Lines Partners Strip ("شركاؤنا في النجاح") */}
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-4">
          <span className="h-[1px] w-16 sm:w-36 bg-gradient-to-r from-transparent via-gold-400/50 to-sky-300/40" />
          <span className="text-xs sm:text-sm font-black text-slate-200 tracking-wide">
            {tx('شركاؤنا في النجاح • خطوط الملاحة العالمية', 'Global Ocean Carrier Alliances', '全球战略合作船司')}
          </span>
          <span className="h-[1px] w-16 sm:w-36 bg-gradient-to-l from-transparent via-gold-400/50 to-sky-300/40" />
        </div>

        <div
          dir="ltr"
          className="rim-lit-capsule rounded-3xl px-5 py-4 sm:px-8 sm:py-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 items-center justify-items-center gap-5 text-slate-200/85"
        >
          {/* 1. MAERSK */}
          <div className="flex items-center gap-2 opacity-85 hover:opacity-100 hover:text-white transition group">
            <div className="w-7 h-7 rounded-md border border-sky-300/40 bg-sky-400/10 flex items-center justify-center text-sky-300 group-hover:border-gold-400/60">
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <polygon points="12,2 14.3,8.5 21,7.5 16,12.5 19.5,18.5 12.8,15.8 9,21.5 9.2,14.6 2.5,13.5 8.5,10" />
              </svg>
            </div>
            <span className="font-black tracking-[0.16em] text-sm">MAERSK</span>
          </div>

          {/* 2. COSCO SHIPPING */}
          <div className="flex flex-col items-center leading-none opacity-85 hover:opacity-100 hover:text-white transition">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-sky-400 inline-block" />
              <span className="font-black tracking-widest text-sm">COSCO</span>
            </div>
            <span className="text-[8px] font-mono tracking-[0.28em] text-sky-300 mt-0.5">SHIPPING</span>
          </div>

          {/* 3. MSC */}
          <div className="flex flex-col items-center leading-none opacity-85 hover:opacity-100 hover:text-white transition font-serif">
            <span className="text-base font-black tracking-tighter">m</span>
            <span className="text-sm font-black tracking-widest -mt-1">SC</span>
            <span className="text-[7px] font-sans tracking-[0.2em] text-gold-300/80 uppercase mt-0.5">
              Mediterranean
            </span>
          </div>

          {/* 4. CMA CGM */}
          <div className="flex flex-col items-center leading-none opacity-85 hover:opacity-100 hover:text-white transition">
            <span className="italic font-black tracking-wider text-sm">CMA CGM</span>
            <span className="w-14 h-0.5 bg-gradient-to-r from-sky-400 via-white to-rose-500 rounded-full mt-1" />
          </div>

          {/* 5. ONE (Ocean Network Express) */}
          <div className="flex flex-col items-center leading-none opacity-85 hover:opacity-100 hover:text-white transition">
            <div className="px-2.5 py-0.5 border-[1.5px] border-slate-300/60 rounded font-black tracking-[0.2em] text-sm">
              ONE
            </div>
            <span className="text-[7px] font-mono tracking-widest text-slate-400 mt-0.5">
              OCEAN NETWORK
            </span>
          </div>

          {/* 6. Hapag-Lloyd */}
          <div className="flex items-center gap-1.5 opacity-85 hover:opacity-100 hover:text-white transition">
            <svg viewBox="0 0 24 18" className="w-5 h-4 text-sky-300 fill-current">
              <path d="M2 15L8 3H13L7 15H2ZM11 15L17 3H22L16 15H11Z" />
            </svg>
            <span className="font-extrabold text-xs tracking-tight">Hapag-Lloyd</span>
          </div>

          {/* 7. EVERGREEN */}
          <div className="col-span-2 sm:col-span-1 flex flex-col items-center leading-none opacity-85 hover:opacity-100 hover:text-white transition">
            <div className="w-4 h-4 rounded-full border border-emerald-400/70 flex items-center justify-center mb-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </div>
            <span className="font-black tracking-[0.14em] text-[11px] text-emerald-200">EVERGREEN</span>
          </div>
        </div>
      </div>
    </div>
  );
}
