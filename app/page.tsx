'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Ship, 
  Calculator, 
  Search, 
  Truck, 
  Headphones, 
  ShieldCheck, 
  Clock, 
  DollarSign, 
  ArrowLeft, 
  Boxes,
  MapPin,
  CheckCircle2,
  FileText,
  Anchor
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { SHIPPING_STAGES } from '@/lib/stages';

export default function HomePage() {
  const router = useRouter();
  const { lang, t } = useTranslation();
  const [quickTrackingNumber, setQuickTrackingNumber] = useState('');
  
  // Interactive CBM Calculator state
  const [calcLength, setCalcLength] = useState('60');
  const [calcWidth, setCalcWidth] = useState('40');
  const [calcHeight, setCalcHeight] = useState('50');
  const [calcCartons, setCalcCartons] = useState('50');
  const [calcWeight, setCalcWeight] = useState('1200');

  const calculateCBM = () => {
    const l = parseFloat(calcLength) || 0;
    const w = parseFloat(calcWidth) || 0;
    const h = parseFloat(calcHeight) || 0;
    const count = parseInt(calcCartons) || 1;
    const cbmPerBox = (l / 100) * (w / 100) * (h / 100);
    return (cbmPerBox * count).toFixed(2);
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickTrackingNumber.trim()) {
      router.push(`/track?number=${encodeURIComponent(quickTrackingNumber.trim())}`);
    }
  };

  return (
    <div className="space-y-12">
      {/* Hero Section matching the mobile app mockup */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-950 via-navy-900 to-navy-950 text-white pt-10 pb-16 px-4 sm:px-6 lg:px-8 border-b border-navy-800">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div className="max-w-5xl mx-auto relative z-10 text-center">
          {/* Brand Flag & Badges */}
          <div className="inline-flex items-center gap-3 bg-navy-800/80 backdrop-blur-md px-4 py-1.5 rounded-full border border-navy-700 text-xs sm:text-sm font-medium mb-6 shadow-md">
            <span className="flex items-center gap-1.5">🇨🇳 China</span>
            <span className="text-gold-400 font-bold">➔</span>
            <span className="flex items-center gap-1.5">🇪🇬 Egypt</span>
            <span className="bg-gold-500 text-navy-950 text-[10px] font-black px-2 py-0.5 rounded-full">
              Weekly Sailings
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight mb-4">
            {t('heroTitle1')}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-gold-400 via-amber-300 to-gold-500">
              {t('heroTitle2')}
            </span>
          </h1>

          <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed mb-8">
            {t('heroSub')}
          </p>

          {/* Quick Tracking Bar */}
          <div className="max-w-xl mx-auto mb-10">
            <form onSubmit={handleTrackSubmit} className="relative flex items-center shadow-2xl rounded-2xl overflow-hidden border-2 border-gold-500/40 focus-within:border-gold-400 transition bg-white/95 text-slate-900 p-1.5">
              <div className="p-3 text-navy-900">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                placeholder={t('trackInputPlaceholder')}
                value={quickTrackingNumber}
                onChange={(e) => setQuickTrackingNumber(e.target.value)}
                className="w-full py-2.5 px-2 text-sm sm:text-base outline-none font-semibold text-navy-950 placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold px-6 py-3 rounded-xl text-sm transition flex items-center gap-2 shrink-0 shadow-md"
              >
                <span>{t('trackBtn')}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </form>
            <div className="flex items-center justify-center gap-2 mt-2 text-xs text-slate-400">
              <span>{t('trySample')}</span>
              <button 
                type="button"
                onClick={() => { setQuickTrackingNumber('VS-2026-1001'); router.push('/track?number=VS-2026-1001'); }}
                className="text-gold-400 hover:underline font-mono">
                VS-2026-1001
              </button>
              <span>•</span>
              <button 
                type="button"
                onClick={() => { setQuickTrackingNumber('VS-2026-1002'); router.push('/track?number=VS-2026-1002'); }}
                className="text-gold-400 hover:underline font-mono">
                VS-2026-1002
              </button>
            </div>
          </div>

          {/* 4 Quick Action Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto text-start">
            {/* Card 1: Quote */}
            <Link
              href="/quote"
              className="bg-navy-900/90 hover:bg-navy-850 p-5 rounded-2xl border border-navy-800 hover:border-gold-500/50 transition-all group flex flex-col justify-between shadow-xl"
            >
              <div className="w-12 h-12 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Calculator className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base group-hover:text-gold-400 transition">{t('card1Title')}</h3>
                <p className="text-xs text-slate-400 mt-1">{t('card1Sub')}</p>
              </div>
            </Link>

            {/* Card 2: Track */}
            <Link
              href="/track"
              className="bg-navy-900/90 hover:bg-navy-850 p-5 rounded-2xl border border-navy-800 hover:border-gold-500/50 transition-all group flex flex-col justify-between shadow-xl"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Ship className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base group-hover:text-gold-400 transition">{t('card2Title')}</h3>
                <p className="text-xs text-slate-400 mt-1">{t('card2Sub')}</p>
              </div>
            </Link>

            {/* Card 3: Warehouse Delivery */}
            <Link
              href="/portal"
              className="bg-navy-900/90 hover:bg-navy-850 p-5 rounded-2xl border border-navy-800 hover:border-gold-500/50 transition-all group flex flex-col justify-between shadow-xl"
            >
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base group-hover:text-gold-400 transition">{t('card3Title')}</h3>
                <p className="text-xs text-slate-400 mt-1">{t('card3Sub')}</p>
              </div>
            </Link>

            {/* Card 4: Contact & WhatsApp */}
            <a
              href="https://wa.me/201000000001"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-navy-900/90 hover:bg-navy-850 p-5 rounded-2xl border border-navy-800 hover:border-gold-500/50 transition-all group flex flex-col justify-between shadow-xl"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Headphones className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base group-hover:text-gold-400 transition">{t('card4Title')}</h3>
                <p className="text-xs text-slate-400 mt-1">{t('card4Sub')}</p>
              </div>
            </a>
          </div>

          {/* Features Strip */}
          <div className="flex flex-wrap items-center justify-center gap-6 mt-12 pt-8 border-t border-navy-800 text-xs sm:text-sm text-slate-300">
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-gold-400" /> {t('feat1')}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-gold-400" /> {t('feat2')}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-gold-400" /> {t('feat3')}
            </span>
          </div>
        </div>
      </section>

      {/* Interactive CBM & Freight Quick Calculator */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-navy-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-gold-400 text-sm font-bold mb-1">
                <Calculator className="w-4 h-4" />
                <span>{t('cbmTitle')}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black">{t('cbmHeader')}</h2>
            </div>
            <Link
              href="/quote"
              className="bg-gold-500 hover:bg-gold-400 text-navy-950 font-bold px-5 py-2.5 rounded-xl text-sm transition shadow-md whitespace-nowrap"
            >
              {t('officialQuoteBtn')}
            </Link>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <p className="text-sm text-slate-600">
                {t('cbmSub')}
              </p>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('lengthCm')}</label>
                  <input
                    type="number"
                    value={calcLength}
                    onChange={(e) => setCalcLength(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-semibold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('widthCm')}</label>
                  <input
                    type="number"
                    value={calcWidth}
                    onChange={(e) => setCalcWidth(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-semibold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('heightCm')}</label>
                  <input
                    type="number"
                    value={calcHeight}
                    onChange={(e) => setCalcHeight(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-semibold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('cartonCount')}</label>
                  <input
                    type="number"
                    value={calcCartons}
                    onChange={(e) => setCalcCartons(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-semibold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('weightKg')}</label>
                  <input
                    type="number"
                    value={calcWeight}
                    onChange={(e) => setCalcWeight(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-semibold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50"
                  />
                </div>
              </div>
            </div>

            {/* Result Box */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-500 font-semibold block mb-1">{t('cbmResultLabel')}</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-navy-950">{calculateCBM()}</span>
                  <span className="text-sm font-bold text-gold-600">CBM (m³)</span>
                </div>
                
                <div className="mt-4 pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>{t('bestFit')}</span>
                    <strong className="text-navy-900 font-bold">
                      {parseFloat(calculateCBM()) < 15 ? t('lclText') : t('fclText')}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('weightKg')}:</span>
                    <strong className="text-navy-900 font-bold">{calcWeight} kg</strong>
                  </div>
                </div>
              </div>

              <Link
                href={`/quote?cbm=${calculateCBM()}&weight=${calcWeight}&packages=${calcCartons}`}
                className="mt-6 w-full py-3 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs sm:text-sm rounded-xl text-center transition block shadow-md"
              >
                {t('fixCbmBtn')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 11 Shipping Stages Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-gold-600 font-bold text-xs uppercase tracking-wider block mb-1">{t('stagesSectionTitle')}</span>
          <h2 className="text-2xl sm:text-3xl font-black text-navy-950">{t('stagesSectionHeader')}</h2>
          <p className="text-sm text-slate-600 mt-2">
            {t('stagesSectionSub')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SHIPPING_STAGES.map((s) => {
            const title = lang === 'en' ? s.titleEn : lang === 'zh' ? s.titleZh : s.titleAr;
            return (
              <div key={s.index} className="bg-white p-4 rounded-2xl border border-slate-200 flex items-start gap-3 hover:border-gold-500/50 transition">
                <div className="w-8 h-8 rounded-full bg-navy-900 text-gold-400 font-bold flex items-center justify-center shrink-0 text-xs">
                  {s.index}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-navy-950">{title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{s.descriptionAr}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
