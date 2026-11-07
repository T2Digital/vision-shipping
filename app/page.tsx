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
  Anchor,
  Compass,
  Sparkles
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
    <div className="space-y-8 sm:space-y-12 pb-24 sm:pb-12">
      {/* ========================================================================= */}
      {/* 🚀 Mobile-First Hero Section (App Style) */}
      {/* ========================================================================= */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-950 via-navy-900 to-navy-950 text-white pt-6 pb-12 sm:pt-12 sm:pb-16 px-4 sm:px-6 lg:px-8 border-b border-navy-800">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div className="max-w-4xl mx-auto relative z-10 text-center">
          {/* Live Sailings Status Badge */}
          <div className="inline-flex items-center gap-2 bg-navy-800/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-navy-700 text-[11px] sm:text-xs font-medium mb-4 sm:mb-6 shadow-md">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-bold text-white">🇨🇳 الصين ➔ 🇪🇬 مصر</span>
            <span className="text-gold-400 font-bold">•</span>
            <span className="text-gold-400 font-bold">رحلات بحرية أسبوعية مباشرة</span>
          </div>

          {/* Main Title - Perfectly responsive without edge overflow */}
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-snug sm:leading-tight mb-3 sm:mb-4 px-2">
            شحنتك من الصين..{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-gold-400 via-amber-300 to-gold-500">
              معانا أسهل وأسرع
            </span>
          </h1>

          <p className="text-slate-300 text-xs sm:text-base max-w-xl mx-auto leading-relaxed mb-6 sm:mb-8 px-2">
            احسب نولون بضاعتك، تابع مسارها خطوة بخطوة عبر 11 مرحلة، واستلمها من الميناء أو واصلة لحد باب مخزنك في مصر.
          </p>

          {/* ===================================================================== */}
          {/* 🔍 Mobile-Optimized Search Card */}
          {/* ===================================================================== */}
          <div className="max-w-xl mx-auto mb-6 sm:mb-8">
            <form onSubmit={handleTrackSubmit} className="relative flex items-center shadow-2xl rounded-2xl overflow-hidden border-2 border-gold-500/50 focus-within:border-gold-400 transition bg-white text-slate-900 p-1.5">
              <input
                type="text"
                placeholder="أدخل رقم الشحنة (مثال: VS-2026-1001)"
                value={quickTrackingNumber}
                onChange={(e) => setQuickTrackingNumber(e.target.value)}
                className="w-full py-2.5 px-3 text-xs sm:text-sm outline-none font-bold text-navy-950 placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="bg-navy-950 hover:bg-navy-900 text-gold-400 font-black px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm transition flex items-center gap-1.5 shrink-0 shadow-md active:scale-95"
              >
                <span>تتبع</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Quick Demo Tracking Chips */}
            <div className="flex items-center justify-center gap-2 mt-2.5 text-[11px] text-slate-400">
              <span className="font-medium">أرقام للتجربة:</span>
              <button 
                type="button"
                onClick={() => { setQuickTrackingNumber('VS-2026-1001'); router.push('/track?number=VS-2026-1001'); }}
                className="px-2 py-0.5 rounded-lg bg-navy-800/80 border border-gold-500/30 text-gold-400 font-mono font-bold hover:bg-navy-800 active:scale-95 transition">
                VS-2026-1001
              </button>
              <button 
                type="button"
                onClick={() => { setQuickTrackingNumber('VS-2026-1002'); router.push('/track?number=VS-2026-1002'); }}
                className="px-2 py-0.5 rounded-lg bg-navy-800/80 border border-gold-500/30 text-gold-400 font-mono font-bold hover:bg-navy-800 active:scale-95 transition">
                VS-2026-1002
              </button>
            </div>
          </div>

          {/* ===================================================================== */}
          {/* 📱 4 App-Style Touch Cards (2x2 Grid) */}
          {/* ===================================================================== */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-4xl mx-auto text-right">
            {/* Card 1: Request Quote */}
            <Link
              href="/quote"
              className="bg-navy-900/95 hover:bg-navy-850 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-navy-800 hover:border-gold-500/50 transition-all group shadow-xl active:scale-95 flex flex-col justify-between"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gold-500/20 text-gold-400 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform">
                <Calculator className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-xs sm:text-base group-hover:text-gold-400 transition">
                  طلب عرض سعر
                </h3>
                <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">
                  احسب تكلفة شحنتك وحجمها بدقة
                </p>
              </div>
            </Link>

            {/* Card 2: 11-Stage Tracking */}
            <Link
              href="/track"
              className="bg-navy-900/95 hover:bg-navy-850 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-navy-800 hover:border-gold-500/50 transition-all group shadow-xl active:scale-95 flex flex-col justify-between"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform">
                <Ship className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-xs sm:text-base group-hover:text-gold-400 transition">
                  تتبع شحنتك
                </h3>
                <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">
                  11 مرحلة من الصين حتى مصر
                </p>
              </div>
            </Link>

            {/* Card 3: Warehouse Doorstep Delivery */}
            <Link
              href="/portal"
              className="bg-navy-900/95 hover:bg-navy-850 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-navy-800 hover:border-gold-500/50 transition-all group shadow-xl active:scale-95 flex flex-col justify-between"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform">
                <Truck className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-xs sm:text-base group-hover:text-gold-400 transition">
                  توصيل للمخزن
                </h3>
                <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">
                  استلام من الميناء أو لبابك
                </p>
              </div>
            </Link>

            {/* Card 4: WhatsApp Support */}
            <a
              href="https://wa.me/201000000001"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-navy-900/95 hover:bg-navy-850 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-navy-800 hover:border-gold-500/50 transition-all group shadow-xl active:scale-95 flex flex-col justify-between"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform">
                <Headphones className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-xs sm:text-base group-hover:text-emerald-400 transition">
                  دعم واتساب 24/7
                </h3>
                <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">
                  فريقنا بالقاهرة وإيو بانتظارك
                </p>
              </div>
            </a>
          </div>

          {/* Quick Value Points */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 mt-6 sm:mt-10 pt-6 border-t border-navy-800/80 text-[11px] sm:text-xs text-slate-300">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-gold-400" />
              <span>إبحار أسبوعي منتظم</span>
            </span>
            <span className="text-slate-600">•</span>
            <span className="flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-gold-400" />
              <span>أقل سعر CBM للنولون</span>
            </span>
            <span className="text-slate-600">•</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
              <span>تخليص جمركي بنظام ACID</span>
            </span>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 📦 Touch-Friendly CBM Calculator */}
      {/* ========================================================================= */}
      <section className="max-w-4xl mx-auto px-3 sm:px-6">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-navy-950 text-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-gold-400 text-xs font-bold mb-0.5">
                <Calculator className="w-4 h-4" />
                <span>حاسبة الحجم والنولون الذكية</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black">احسب حجم شحنتك بالمتر المكعب (CBM)</h2>
            </div>
            <Link
              href="/quote"
              className="bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black px-4 py-2 rounded-xl text-xs transition shadow-md whitespace-nowrap active:scale-95"
            >
              طلب تسعير رسمي ➔
            </Link>
          </div>

          <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <p className="text-xs text-slate-600">
                أدخل أبعاد الكرتونة الواحدة بالسم وعدد الكراتين لحساب الحجم الكلي فوراً:
              </p>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">الطول (سم)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={calcLength}
                    onChange={(e) => setCalcLength(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-bold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">العرض (سم)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={calcWidth}
                    onChange={(e) => setCalcWidth(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-bold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">الارتفاع (سم)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={calcHeight}
                    onChange={(e) => setCalcHeight(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-bold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">عدد الكراتين / الطرود</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={calcCartons}
                    onChange={(e) => setCalcCartons(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-bold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">الوزن الإجمالي (كجم)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={calcWeight}
                    onChange={(e) => setCalcWeight(e.target.value)}
                    className="w-full p-2.5 border rounded-xl font-bold text-center text-navy-950 focus:border-gold-500 focus:outline-none bg-slate-50 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Result Box */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-500 font-bold block mb-1">الحجم الإجمالي المقدر:</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-black text-navy-950">{calculateCBM()}</span>
                  <span className="text-sm font-bold text-gold-600">CBM (م³)</span>
                </div>
                
                <div className="mt-3 pt-3 border-t border-slate-200 space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>النوع المناسب:</span>
                    <strong className="text-navy-900 font-bold">
                      {parseFloat(calculateCBM()) < 15 ? 'شحن جزئي (LCL)' : 'حاوية كاملة (FCL)'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>الوزن:</span>
                    <strong className="text-navy-900 font-bold">{calcWeight} كجم</strong>
                  </div>
                </div>
              </div>

              <Link
                href={`/quote?cbm=${calculateCBM()}&weight=${calcWeight}&packages=${calcCartons}`}
                className="mt-4 w-full py-2.5 bg-navy-950 hover:bg-navy-900 text-gold-400 font-black text-xs rounded-xl text-center transition block shadow-md active:scale-95"
              >
                تثبيت هذا الحجم في طلب الشحن ➔
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 🚢 11 Shipping Stages Section (App Timeline Style) */}
      {/* ========================================================================= */}
      <section className="max-w-4xl mx-auto px-3 sm:px-6">
        <div className="text-center max-w-xl mx-auto mb-6">
          <span className="text-gold-600 font-bold text-xs uppercase tracking-wider block mb-1">
            رحلة شحنتك بالكامل
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-navy-950">
            11 مرحلة متكاملة من المصنع حتى مخزنك
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            تحديث فوري لكل حركة لحاويتك وبضاعتك مع إشعار واتساب تلقائي
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {SHIPPING_STAGES.map((s) => {
            const title = lang === 'en' ? s.titleEn : lang === 'zh' ? s.titleZh : s.titleAr;
            return (
              <div 
                key={s.index} 
                className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-start gap-3 hover:border-gold-500/50 transition shadow-sm active:scale-98"
              >
                <div className="w-8 h-8 rounded-xl bg-navy-950 text-gold-400 font-black flex items-center justify-center shrink-0 text-xs shadow-sm">
                  {s.index}
                </div>
                <div className="text-right">
                  <h4 className="text-xs sm:text-sm font-bold text-navy-950">{title}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{s.descriptionAr}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
