'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  Calendar,
  Clock,
  MapPin,
  Search,
  Ship,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Building2,
  Warehouse,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';

export interface ScheduleOrigin {
  code: string;
  ar: string;
  en: string;
  country: 'CN';
}

export interface ScheduleDest {
  code: string;
  ar: string;
  en: string;
  country: 'EG' | 'SA' | 'AE';
  baseDays: number;
  cbmRateUSD: number;
  fcl20USD: number;
  fcl40hcUSD: number;
}

const CHINA_PORTS: ScheduleOrigin[] = [
  { code: 'CNNGB', ar: 'نينغبو / إيوو (Ningbo / Yiwu)', en: 'Ningbo / Yiwu (CNNGB)', country: 'CN' },
  { code: 'CNNSA', ar: 'كوانزو نانشا (Guangzhou Nansha)', en: 'Guangzhou Nansha (CNNSA)', country: 'CN' },
  { code: 'CNYTN', ar: 'شينزن يانتيان (Shenzhen Yantian)', en: 'Shenzhen Yantian (CNYTN)', country: 'CN' },
  { code: 'CNSHA', ar: 'شنغهاي (Shanghai)', en: 'Shanghai (CNSHA)', country: 'CN' },
];

const MENA_PORTS: ScheduleDest[] = [
  { code: 'EGALY', ar: 'ميناء الإسكندرية - مصر', en: 'Alexandria Port, Egypt', country: 'EG', baseDays: 19, cbmRateUSD: 145, fcl20USD: 1850, fcl40hcUSD: 3050 },
  { code: 'EGSOK', ar: 'ميناء العين السخنة - مصر', en: 'Ain Sokhna Port, Egypt', country: 'EG', baseDays: 16, cbmRateUSD: 140, fcl20USD: 1790, fcl40hcUSD: 2950 },
  { code: 'EGPSD', ar: 'ميناء بورسعيد - مصر', en: 'Port Said, Egypt', country: 'EG', baseDays: 18, cbmRateUSD: 145, fcl20USD: 1820, fcl40hcUSD: 3020 },
  { code: 'SAJED', ar: 'ميناء جدة الإسلامي - السعودية', en: 'Jeddah Islamic Port, KSA', country: 'SA', baseDays: 14, cbmRateUSD: 130, fcl20USD: 1680, fcl40hcUSD: 2790 },
  { code: 'SADMM', ar: 'ميناء الملك عبد العزيز - الدمام', en: 'Dammam Port, KSA', country: 'SA', baseDays: 17, cbmRateUSD: 135, fcl20USD: 1750, fcl40hcUSD: 2890 },
  { code: 'AEJEA', ar: 'ميناء جبل علي - دبي، الإمارات', en: 'Jebel Ali Port, Dubai', country: 'AE', baseDays: 12, cbmRateUSD: 115, fcl20USD: 1490, fcl40hcUSD: 2490 },
  { code: 'AEKHL', ar: 'ميناء خليفة - أبوظبي، الإمارات', en: 'Khalifa Port, Abu Dhabi', country: 'AE', baseDays: 13, cbmRateUSD: 120, fcl20USD: 1550, fcl40hcUSD: 2580 },
];

const CARRIERS = [
  { name: 'COSCO SHIPPING', vessel: 'COSCO SHIPPING GEMINI', badge: 'DIRECT', dayOffset: 2, daysDelta: 0 },
  { name: 'MSC', vessel: 'MSC AMELIA', badge: 'FAST LINE', dayOffset: 5, daysDelta: -1 },
  { name: 'MAERSK', vessel: 'MAERSK MC-KINNEY MOLLER', badge: 'WEEKLY', dayOffset: 8, daysDelta: 1 },
];

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr || Date.now());
  if (Number.isNaN(d.getTime())) return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

interface SailingScheduleFinderProps {
  defaultCountry?: 'EG' | 'SA' | 'AE';
  compact?: boolean;
}

export default function SailingScheduleFinder({
  defaultCountry = 'EG',
  compact = false,
}: SailingScheduleFinderProps) {
  const { tx, isRTL } = useTranslation();
  const ForwardArrow = isRTL ? ArrowLeft : ArrowRight;

  const [originCode, setOriginCode] = useState('CNNGB');
  const [destCode, setDestCode] = useState(
    defaultCountry === 'SA' ? 'SAJED' : defaultCountry === 'AE' ? 'AEJEA' : 'EGALY'
  );
  const [originMode, setOriginMode] = useState<'DOOR' | 'TERMINAL'>('TERMINAL');
  const [destMode, setDestMode] = useState<'DOOR' | 'TERMINAL'>('DOOR');
  const [startDate, setStartDate] = useState('2026-12-28');
  const [reversed, setReversed] = useState(false);
  const [searched, setSearched] = useState(true);

  useEffect(() => {
    setStartDate(new Date().toISOString().slice(0, 10));
  }, []);

  const selectedOrigin = CHINA_PORTS.find((p) => p.code === originCode) || CHINA_PORTS[0];
  const selectedDest = MENA_PORTS.find((p) => p.code === destCode) || MENA_PORTS[0];

  const doorAddonUSD = (originMode === 'DOOR' ? 140 : 0) + (destMode === 'DOOR' ? 120 : 0);
  const serviceLabel =
    originMode === 'DOOR' && destMode === 'DOOR'
      ? tx('من باب المصنع لباب مخزنك (Door-to-Door)', 'Door-to-Door')
      : originMode === 'TERMINAL' && destMode === 'DOOR'
      ? tx('من الميناء لباب مخزنك (Port-to-Door)', 'Port-to-Door')
      : originMode === 'DOOR' && destMode === 'TERMINAL'
      ? tx('من باب المصنع للميناء (Door-to-Port)', 'Door-to-Port')
      : tx('من الميناء للميناء (Port-to-Port)', 'Port-to-Port');

  const sailings = useMemo(() => {
    return CARRIERS.map((c, idx) => {
      const etd = addDays(startDate, c.dayOffset);
      const transitDays = Math.max(10, selectedDest.baseDays + c.daysDelta + (originMode === 'DOOR' ? 2 : 0) + (destMode === 'DOOR' ? 2 : 0));
      const eta = addDays(etd, transitDays);
      return {
        id: `${c.name}-${idx}`,
        carrier: c.name,
        vessel: c.vessel,
        badge: c.badge,
        etd,
        eta,
        transitDays,
        cbmUSD: selectedDest.cbmRateUSD + (originMode === 'DOOR' ? 15 : 0) + (destMode === 'DOOR' ? 12 : 0),
        fcl20USD: selectedDest.fcl20USD + doorAddonUSD + idx * 45,
        fcl40hcUSD: selectedDest.fcl40hcUSD + doorAddonUSD + idx * 70,
      };
    });
  }, [startDate, selectedDest, originMode, destMode, doorAddonUSD]);

  const handleClear = () => {
    setOriginCode('CNNGB');
    setDestCode('EGALY');
    setOriginMode('TERMINAL');
    setDestMode('DOOR');
    setStartDate(new Date().toISOString().slice(0, 10));
    setReversed(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-gold-300 mb-1">
            <Ship className="w-3.5 h-3.5" />
            <span>{tx('مخطط الرحلات ومواعيد الإبحار الأسبوعية', 'Weekly Sailing Schedule & Route Finder')}</span>
          </span>
          <h2 className={`${compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'} font-black text-white`}>
            {tx('اختر مسار شحنتك وموعد جاهزية البضاعة', 'Plan Your Route, Service Mode & Sailing Date')}
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full rim-lit-capsule text-[11px] font-bold text-sky-100 self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{serviceLabel}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hapag-Lloyd-Inspired Route & Door/Terminal Card (Elevated in Royal Sapphire + Gold!) */}
        <div className="lg:col-span-5 rim-lit-card rounded-3xl p-5 sm:p-6 space-y-4 text-white">
          {/* Start Location */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-black text-sky-100">
              <MapPin className="w-3.5 h-3.5 text-gold-400" />
              <span>
                {tx(
                  'نقطة البداية (ميناء أو مدينة الصين)',
                  'Start Location (China)'
                )}
              </span>
            </label>
            <div className="relative">
              <select
                value={originCode}
                onChange={(e) => setOriginCode(e.target.value)}
                className="w-full py-3 px-3.5 rounded-xl bg-[#04122b] border border-sky-400/35 text-sm font-bold text-white outline-none focus:border-gold-400 transition"
              >
                {CHINA_PORTS.map((p) => (
                  <option key={p.code} value={p.code} className="bg-[#04122b] text-white">
                    {tx(p.ar, p.en)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setOriginMode('DOOR')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                  originMode === 'DOOR'
                    ? 'bg-gold-400/15 border-gold-400 text-gold-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-sky-400/40'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${originMode === 'DOOR' ? 'border-gold-400' : 'border-slate-400'}`}>
                  {originMode === 'DOOR' && <span className="w-1.5 h-1.5 rounded-full bg-gold-400" />}
                </span>
                <Building2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{tx('استلام من المصنع', 'From Door')}</span>
              </button>

              <button
                type="button"
                onClick={() => setOriginMode('TERMINAL')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                  originMode === 'TERMINAL'
                    ? 'bg-gold-400/15 border-gold-400 text-gold-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-sky-400/40'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${originMode === 'TERMINAL' ? 'border-gold-400' : 'border-slate-400'}`}>
                  {originMode === 'TERMINAL' && <span className="w-1.5 h-1.5 rounded-full bg-gold-400" />}
                </span>
                <Warehouse className="w-3 h-3 shrink-0" />
                <span className="truncate">{tx('بالميناء / المخزن', 'At Terminal')}</span>
              </button>
            </div>
          </div>

          {/* Swap Direction Button (Hapag-Lloyd signature control!) */}
          <button
            type="button"
            onClick={() => setReversed((r) => !r)}
            className="w-full py-2 rounded-xl bg-[#072047] hover:bg-[#0b2f66] border border-sky-400/30 text-sky-200 hover:text-gold-300 transition flex items-center justify-center gap-2 text-xs font-black active:scale-[0.99]"
            title={tx('عكس عرض الاتجاه', 'Swap Direction Display')}
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>{tx('تبديل الاتجاه', 'Swap Route')}</span>
          </button>

          {/* End Location */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-black text-sky-100">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>{tx('نقطة الوصول (مصر / السعودية / الإمارات)', 'End Location (Egypt / KSA / UAE)')}</span>
            </label>
            <select
              value={destCode}
              onChange={(e) => setDestCode(e.target.value)}
              className="w-full py-3 px-3.5 rounded-xl bg-[#04122b] border border-sky-400/35 text-sm font-bold text-white outline-none focus:border-gold-400 transition"
            >
              {MENA_PORTS.map((p) => (
                <option key={p.code} value={p.code} className="bg-[#04122b] text-white">
                  {tx(p.ar, p.en)}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setDestMode('DOOR')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                  destMode === 'DOOR'
                    ? 'bg-emerald-400/15 border-emerald-400 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-sky-400/40'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${destMode === 'DOOR' ? 'border-emerald-400' : 'border-slate-400'}`}>
                  {destMode === 'DOOR' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                </span>
                <Building2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{tx('توصيل لباب مخزنك', 'To Your Door')}</span>
              </button>

              <button
                type="button"
                onClick={() => setDestMode('TERMINAL')}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                  destMode === 'TERMINAL'
                    ? 'bg-emerald-400/15 border-emerald-400 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-sky-400/40'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${destMode === 'TERMINAL' ? 'border-emerald-400' : 'border-slate-400'}`}>
                  {destMode === 'TERMINAL' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                </span>
                <Warehouse className="w-3 h-3 shrink-0" />
                <span className="truncate">{tx('استلام من الميناء', 'At Terminal')}</span>
              </button>
            </div>
          </div>

          {/* Start Date */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-black text-sky-100">
              <Calendar className="w-3.5 h-3.5 text-gold-400" />
              <span>{tx('تاريخ جاهزية البضاعة للشحن', 'Cargo Ready / Start Date')}</span>
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              dir="ltr"
              className="w-full py-2.5 px-3.5 rounded-xl bg-[#04122b] border border-sky-400/35 text-sm font-mono font-bold text-white outline-none focus:border-gold-400 transition"
            />
          </div>

          {/* Search & Clear Actions */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setSearched(true)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 font-black text-sm shadow-gold-glow transition flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              <Search className="w-4 h-4 stroke-[2.6]" />
              <span>{tx('ابحث عن مواعيد الإبحار والتكلفة', 'Search Sailings & Rates')}</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="w-full py-2 rounded-xl bg-transparent hover:bg-white/5 border border-sky-400/25 text-slate-300 hover:text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tx('إعادة ضبط', 'Clear')}</span>
            </button>
          </div>
        </div>

        {/* Live Matching Sailing Options */}
        <div className="lg:col-span-7 space-y-3">
          {searched &&
            sailings.map((s) => (
              <div
                key={s.id}
                className="rim-lit-card rounded-3xl p-4 sm:p-5 text-white space-y-4 hover:border-gold-400/55 transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-gold-400/15 border border-gold-400/40 flex items-center justify-center text-gold-300 shrink-0">
                      <Ship className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white">{s.carrier}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[9.5px] font-black">
                          {s.badge}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-300 font-mono">{s.vessel}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-black text-gold-300 bg-gold-400/10 border border-gold-400/30 px-3 py-1 rounded-full ltr-num">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {s.transitDays} {tx('يوم', 'Days')}
                    </span>
                  </div>
                </div>

                {/* Route Timeline (flips cleanly when Swap is toggled!) */}
                <div className={`flex items-center justify-between gap-3 text-xs ${reversed ? 'flex-row-reverse' : ''}`}>
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <CountryFlag code="CN" />
                      <span className="font-black text-white truncate">{selectedOrigin.code}</span>
                    </div>
                    <span className="block font-mono text-[11px] text-sky-300 ltr-num">{s.etd}</span>
                    <span className="block text-[10px] text-slate-400">
                      {originMode === 'DOOR' ? tx('استلام من المصنع', 'Door Pickup') : tx('رصيف الميناء', 'Terminal')}
                    </span>
                  </div>

                  <div className="flex-1 flex items-center gap-1 px-2">
                    <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
                    <span className="flex-1 h-[2px] border-t-2 border-dashed border-sky-400/50" />
                    <Ship className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                    <span className="flex-1 h-[2px] border-t-2 border-dashed border-emerald-400/50" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  </div>

                  <div className="space-y-0.5 text-end min-w-0">
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="font-black text-white truncate">{selectedDest.code}</span>
                      <CountryFlag code={selectedDest.country} />
                    </div>
                    <span className="block font-mono text-[11px] text-emerald-300 ltr-num">{s.eta}</span>
                    <span className="block text-[10px] text-slate-400">
                      {destMode === 'DOOR' ? tx('توصيل للمخزن', 'Door Delivery') : tx('ميناء الوصول', 'Terminal')}
                    </span>
                  </div>
                </div>

                {/* Direction indicator badge */}
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-sky-200/90">
                  <span>
                    {reversed
                      ? tx('اتجاه العرض: رحلة عودة (ميناء الوصول ➔ الصين)', 'Direction: Return Route (Destination ➔ China)')
                      : tx('اتجاه العرض: استيراد مباشر (الصين ➔ ميناء الوصول)', 'Direction: Direct Import (China ➔ Destination)')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <div className="px-2.5 py-1 rounded-lg bg-[#04122b] border border-sky-400/25">
                      <span className="text-slate-400">LCL / CBM: </span>
                      <strong className="text-gold-300 font-mono ltr-num">~${s.cbmUSD}</strong>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-[#04122b] border border-sky-400/25">
                      <span className="text-slate-400">20ft: </span>
                      <strong className="text-white font-mono ltr-num">~${s.fcl20USD.toLocaleString()}</strong>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-[#04122b] border border-sky-400/25">
                      <span className="text-slate-400">40HC: </span>
                      <strong className="text-emerald-300 font-mono ltr-num">~${s.fcl40hcUSD.toLocaleString()}</strong>
                    </div>
                  </div>

                  <Link
                    href={`/quote?country=${selectedDest.country}`}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 font-black text-xs flex items-center gap-1.5 shadow-md transition active:scale-95"
                  >
                    <span>{tx('احجز / اطلب عرض سعر رسمي', 'Book / Request Quote')}</span>
                    <ForwardArrow className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
