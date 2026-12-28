'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Ship,
  ShoppingBag,
  Calculator,
  Truck,
  Headphones,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Globe2,
  Search,
  ScanBarcode,
  ShieldCheck,
  Zap,
  Box,
  Film,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { SHIPPING_STAGES } from '@/lib/stages';
import ProductCard3D from '@/components/three/ProductCard3D';
import { localizeLogisticsText } from '@/lib/three-cleanup';
import CountryFlag from '@/components/ui/CountryFlag';
import CarrierPartnersStrip from '@/components/cinematic/CarrierPartnersStrip';
import UnifiedHeroStage from '@/components/cinematic/UnifiedHeroStage';
import SailingScheduleFinder from '@/components/cinematic/SailingScheduleFinder';
import LazyViewport from '@/components/ui/LazyViewport';
import TrackingBarcodeScanner from '@/components/ui/TrackingBarcodeScanner';
import {
  ModernSpeedBoltIcon,
  ModernCustomsShieldIcon,
  ModernIsoCube3DIcon,
  ModernConcierge24Icon,
  ModernGantryCraneIcon,
} from '@/components/ui/ModernIcons';
import { motion } from 'framer-motion';

// Progressive lazy loading of WebGL 3D engines so First Contentful Paint stays instant
const InteractiveEarthGlobe3D = dynamic(
  () => import('@/components/cinematic/InteractiveEarthGlobe3D'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[380px] sm:h-[440px] rounded-full bg-sky-950/30 border border-sky-400/20 flex items-center justify-center text-gold-300 text-xs font-bold animate-pulse">
        Loading 3D Night-Lights Earth...
      </div>
    ),
  }
);

const CinematicMaritimeJourney = dynamic(
  () => import('@/components/cinematic/CinematicMaritimeJourney'),
  {
    ssr: false,
    loading: () => (
      <div className="max-w-7xl mx-auto px-4">
        <div className="w-full h-[540px] rounded-[32px] bg-[#04122a] border border-sky-400/25 flex items-center justify-center text-gold-300 text-xs font-bold animate-pulse">
          Initializing 5-Act 3D Port, Gantry Cranes & Vessel Stage...
        </div>
      </div>
    ),
  }
);

const ContainerLoader3D = dynamic(() => import('@/components/three/ContainerLoader3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[260px] rounded-3xl bg-navy-900/50 border border-navy-800 animate-pulse" />
  ),
});

export default function HomePage() {
  const router = useRouter();
  const { lang, tx, isRTL } = useTranslation();
  const DirArrow = isRTL ? ArrowLeft : ArrowRight;

  const REGIONAL_HUBS = {
    EG: {
      name: tx('مصر', 'Egypt', '埃及'),
      ports: tx('السخنة • الإسكندرية • بورسعيد', 'Sokhna • Alexandria • Port Said', '苏赫奈 • 亚历山大 • 塞得港'),
      currency: 'EGP',
      rate: 50.25,
      cbmSea: 145,
    },
    SA: {
      name: tx('السعودية', 'Saudi Arabia', '沙特'),
      ports: tx('جدة الإسلامي • الدمام', 'Jeddah Islamic • Dammam', '吉达 • 达曼'),
      currency: 'SAR',
      rate: 3.75,
      cbmSea: 130,
    },
    AE: {
      name: tx('الإمارات', 'UAE', '阿联酋'),
      ports: tx('ميناء جبل علي • خليفة', 'Jebel Ali • Khalifa Port', '杰贝阿里 • 哈利法港'),
      currency: 'AED',
      rate: 3.67,
      cbmSea: 115,
    },
  };

  const [activeWorld, setActiveWorld] = useState<'FREIGHT' | 'MARKET'>('FREIGHT');
  const [worldAutoRotate, setWorldAutoRotate] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState<'EG' | 'SA' | 'AE'>('EG');
  const [quickTrackingNumber, setQuickTrackingNumber] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);

  // Auto-rotate between Sea Freight & Factory Store tabs every 7s until user clicks manually
  useEffect(() => {
    if (!worldAutoRotate) return;
    const id = setInterval(() => {
      setActiveWorld((w) => (w === 'FREIGHT' ? 'MARKET' : 'FREIGHT'));
    }, 7000);
    return () => clearInterval(id);
  }, [worldAutoRotate]);

  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);

  const [calcLength, setCalcLength] = useState('60');
  const [calcWidth, setCalcWidth] = useState('45');
  const [calcHeight, setCalcHeight] = useState('50');
  const [calcCartons, setCalcCartons] = useState('85');
  const [calcWeight, setCalcWeight] = useState('1850');

  useEffect(() => {
    Promise.all([
      fetch(`/api/products?country=${selectedCountry}&featured=true`).then((r) => r.json()),
      fetch(`/api/couriers?country=${selectedCountry}`).then((r) => r.json()),
    ])
      .then(([prodData, courData]) => {
        if (prodData.success) setFeaturedProducts((prodData.products || []).slice(0, 3));
        if (courData.success) setCouriers(courData.couriers || []);
      })
      .catch(() => {});
  }, [selectedCountry]);

  const calculateCBMNumber = () => {
    const l = parseFloat(calcLength) || 0;
    const w = parseFloat(calcWidth) || 0;
    const h = parseFloat(calcHeight) || 0;
    const count = parseInt(calcCartons) || 1;
    const val = (l / 100) * (w / 100) * (h / 100) * count;
    return Math.round(val * 100) / 100;
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickTrackingNumber.trim()) {
      router.push(`/track?number=${encodeURIComponent(quickTrackingNumber.trim())}`);
    } else {
      router.push('/track?number=VS-2026-1001');
    }
  };

  const hub = REGIONAL_HUBS[selectedCountry];
  const currentCBM = calculateCBMNumber();

  return (
    <div className="space-y-12 sm:space-y-16 pb-28 sm:pb-16">
      {/* ========================================================================= */}
      {/* 🌐 ACT 0: UNIFIED 3D + SATELLITE HERO (FIRST THING VISIBLE ON LOAD!)      */}
      {/* ========================================================================= */}
      <section className="relative overflow-hidden text-white pt-3 pb-10 sm:pt-4 sm:pb-14">
        {/* Seamless Live Panoramic App Backdrop (matches rest of app with smooth FREIGHT ⇄ MARKET cross-fade!) */}
        <div
          className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ${
            activeWorld === 'FREIGHT' ? 'opacity-45' : 'opacity-0'
          }`}
          style={{ backgroundImage: "url('/assets/cinematic/hero-maritime-backdrop.jpg')" }}
        />
        <div
          className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ${
            activeWorld === 'MARKET' ? 'opacity-40' : 'opacity-0'
          }`}
          style={{ backgroundImage: "url('/assets/cinematic/market-factory-backdrop.jpg')" }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 18% 28%, rgba(14,165,233,0.24), transparent 48%), radial-gradient(ellipse at 85% 22%, rgba(251,191,36,0.14), transparent 44%), linear-gradient(180deg, rgba(4,18,43,0.42) 0%, rgba(4,18,43,0.22) 55%, rgba(3,12,28,0.68) 100%)',
          }}
        />

        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10 space-y-5">
          {/* UNIFIED FULL-WIDTH ENGINE WITH FLOATING BRAND & HERO OVERLAY INSIDE */}
          <div id="cinematic-3d-journey" className="scroll-mt-20">
            <UnifiedHeroStage
              activeWorld={activeWorld}
              selectedCountry={selectedCountry}
              onSelectCountry={(c) => setSelectedCountry(c)}
              overlayContent={
                <div className="mx-auto max-w-[330px] sm:max-w-2xl rounded-[20px] sm:rounded-[32px] bg-[#020b1d]/42 backdrop-blur-[2px] border border-sky-300/25 px-3 py-2.5 sm:px-8 sm:py-5 shadow-[0_14px_36px_rgba(1,6,20,0.45)] space-y-2 sm:space-y-3 text-center">
                  {/* Brand Wordmark above headline */}
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full bg-[#020817]/60 border border-gold-400/35 shadow-md">
                    <span className="text-[9.5px] sm:text-xs font-black tracking-wider gold-foil-text whitespace-nowrap">
                      VISION SHIPPING
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="inline-flex items-center gap-1 text-[9.5px] sm:text-[11px] font-bold text-sky-100 whitespace-nowrap">
                      <CountryFlag code="CN" />
                      <span>{isRTL ? '⬅' : '➔'}</span>
                      <CountryFlag code={selectedCountry} />
                      <span className="text-gold-300 font-black">{hub.name}</span>
                    </span>
                  </div>

                  {/* Auto-Rotating World Toggle (Compact single-line on mobile!) */}
                  <div className="flex items-center justify-center">
                    <div className="inline-flex p-0.5 sm:p-1 rounded-full rim-lit-capsule bg-[#020817]/55 shadow-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setWorldAutoRotate(false);
                          setActiveWorld('FREIGHT');
                        }}
                        className={`px-2.5 sm:px-5 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-black transition-all flex items-center gap-1 sm:gap-1.5 whitespace-nowrap ${
                          activeWorld === 'FREIGHT'
                            ? 'bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 text-navy-950 shadow-[0_0_16px_rgba(245,158,11,0.5)]'
                            : 'text-white/95 bg-white/5 hover:bg-white/15'
                        }`}
                      >
                        <Ship className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                        <span className="sm:hidden">{tx('الشحن البحري', 'Sea Freight', '海运')}</span>
                        <span className="hidden sm:inline">{tx('الشحن البحري والتخليص', 'Sea Freight & Customs', '海运与清关')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setWorldAutoRotate(false);
                          setActiveWorld('MARKET');
                        }}
                        className={`px-2.5 sm:px-5 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-black transition-all flex items-center gap-1 sm:gap-1.5 whitespace-nowrap ${
                          activeWorld === 'MARKET'
                            ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-navy-950 shadow-[0_0_16px_rgba(52,211,153,0.45)]'
                            : 'text-white/95 bg-white/5 hover:bg-white/15'
                        }`}
                      >
                        <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                        <span className="sm:hidden">{tx('متجر المصانع', 'Factory Store', '工厂商城')}</span>
                        <span className="hidden sm:inline">{tx('متجر المصانع والاستيراد', 'Factory Store & Sourcing', '工厂直采商城')}</span>
                      </button>
                    </div>
                  </div>

                  {activeWorld === 'FREIGHT' ? (
                    <>
                      <h1
                        className={`text-[17px] sm:text-3xl ${
                          lang === 'en' ? 'lg:text-[34px]' : 'lg:text-[40px]'
                        } font-black leading-[1.24] tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.88)]`}
                      >
                        <span className="block text-white">
                          {tx('فيجن للشحن البحري الذكي من', 'VISION Smart Sea Freight from', 'VISION 智能海运从')}
                        </span>
                        <span className="gold-foil-text block mt-0.5">
                          {tx('مصانع الصين لباب مخزنك', 'China Factories to Your Warehouse', '中国工厂直达您的仓库')}
                        </span>
                      </h1>

                      <div className="max-w-lg mx-auto">
                        <form
                          onSubmit={handleTrackSubmit}
                          className="flex items-center rounded-full rim-lit-capsule bg-[#020817]/75 p-1 shadow-[0_10px_28px_rgba(1,8,24,0.85)] focus-within:border-gold-400 transition"
                        >
                          <button
                            type="button"
                            onClick={() => setScannerOpen(true)}
                            title={tx('مسح باركود أو QR الشحنة بالكاميرا', 'Scan Shipment Barcode / QR')}
                            aria-label="Scan barcode"
                            className="ps-2.5 sm:ps-3 pe-1 sm:pe-1.5 text-gold-300 hover:text-gold-200 transition shrink-0 active:scale-90"
                          >
                            <ScanBarcode className="w-4 h-4 sm:w-5 sm:h-5" />
                          </button>
                          <input
                            type="text"
                            placeholder={tx(
                              'رقم الشحنة (VS-2026-1001)',
                              'Tracking No. (VS-2026-1001)',
                              '运单号 (VS-2026-1001)'
                            )}
                            value={quickTrackingNumber}
                            onChange={(e) => setQuickTrackingNumber(e.target.value)}
                            dir={quickTrackingNumber ? 'ltr' : undefined}
                            className="w-full min-w-0 py-1.5 sm:py-2 px-1 sm:px-1.5 bg-transparent text-[11px] sm:text-sm outline-none font-bold text-white placeholder:text-slate-300/85"
                          />
                          <button
                            type="submit"
                            className="bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 font-black px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm transition-all flex items-center gap-1 shrink-0 whitespace-nowrap shadow-[0_4px_16px_rgba(245,158,11,0.5)] active:scale-95"
                          >
                            <span>{tx('تتبع 3D', 'Track', '追踪')}</span>
                            <Search className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.6]" />
                          </button>
                        </form>
                      </div>
                    </>
                  ) : (
                    <>
                      <h1 className="text-[17px] sm:text-3xl lg:text-[38px] font-black leading-[1.24] drop-shadow-[0_4px_16px_rgba(0,0,0,0.88)]">
                        <span className="block text-white">
                          {tx('تسوّق واستورد منتجات', 'Source & Import Directly from', '直接采购与进口')}
                        </span>
                        <span className="gold-foil-text block mt-0.5">
                          {tx('موردينا المعتمدين بالصين', 'Our Contracted China Factories', '中国认证签约工厂')}
                        </span>
                      </h1>

                      <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                        <Link
                          href="/market"
                          className="py-1.5 sm:py-2.5 px-4 sm:px-6 rounded-full bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 font-black text-[11px] sm:text-sm shadow-[0_6px_18px_rgba(245,158,11,0.45)] transition flex items-center gap-1.5 whitespace-nowrap active:scale-95"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>{tx('معرض المصانع', 'Factory Store')}</span>
                          <CountryFlag code={selectedCountry} />
                          <DirArrow className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        </Link>

                        <Link
                          href="/quote"
                          className="py-1.5 sm:py-2.5 px-3.5 sm:px-5 rounded-full rim-lit-capsule bg-[#020817]/65 text-gold-300 font-bold text-[10.5px] sm:text-sm hover:border-gold-400 transition whitespace-nowrap"
                        >
                          {tx('اشحن بضاعتك', 'Ship Cargo', '托运货物')}
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              }
            />
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 📅 HAPAG-LLOYD-GRADE ROUTE & SAILING SCHEDULE FINDER (CHINA ➔ EG/SA/AE)   */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SailingScheduleFinder defaultCountry={selectedCountry} compact />
      </section>

      {/* ========================================================================= */}
      {/* 🛍️ REGIONAL SUPPLIER SHOWCASE STRIP */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-gold-400" />
              <span>
                {tx(
                  'منتجات الموردين المتعاقدين • متوفرة للتوريد إلى',
                  'Contracted Factory Products • Ready for',
                  '签约工厂精选产品 • 支持发往'
                )}
              </span>
              <CountryFlag code={selectedCountry} />
              <span className="text-gold-300">{hub.name}</span>
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-white drop-shadow mt-1">
              {tx(
                `أقوى فرص الاستيراد والتجارة الجاهزة بعملة (${hub.currency})`,
                `Top Wholesale & Import Opportunities in ${hub.currency}`,
                `热门批发与进口货源 (${hub.currency})`
              )}
            </h2>
          </div>

          <Link
            href="/market"
            className="py-2.5 px-5 rounded-full bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs shadow-lg transition inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <span>{tx('تصفح الكتالوج الكامل وسلة التوريد', 'Browse Full Factory Catalog', '浏览完整工厂目录')}</span>
            <DirArrow className="w-3.5 h-3.5" />
          </Link>
        </div>

        {featuredProducts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredProducts.map((prod) => (
              <ProductCard3D
                key={prod.id}
                product={prod}
                countryCode={selectedCountry}
                currencyInfo={{
                  currency: hub.currency,
                  rate: hub.rate,
                  cbmSeaRateUSD: hub.cbmSea,
                }}
                onAddToCart={() => router.push('/market')}
              />
            ))}
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* 📦 3D INTERACTIVE CONTAINER LOADER & CBM CALCULATOR */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rim-lit-capsule rounded-3xl overflow-hidden text-white">
          <div className="bg-[#030D24]/85 border-b border-sky-400/20 text-white p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-gold-400 text-xs font-bold mb-1">
                <Calculator className="w-4 h-4" />
                <span>
                  {tx(
                    'محاكاة ثلاثية الأبعاد لحجم الشحنة وتعبئة الحاويات',
                    'Real-Time 3D Cargo CBM & Container Stuffing Simulator',
                    '3D 实时体积与装柜模拟器'
                  )}
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black">
                {tx(
                  'احسب الـ CBM وشاهد بضاعتك داخل الحاوية 3D مباشرة',
                  'Calculate CBM & Preview Your Cargo Stacked in 3D',
                  '计算 CBM 并 3D 预览集装箱装载'
                )}
              </h2>
            </div>
            <Link
              href={`/quote?cbm=${currentCBM}&weight=${calcWeight}&packages=${calcCartons}&country=${selectedCountry}`}
              className="bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black px-5 py-3 rounded-xl text-xs transition shadow-lg whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <span>{tx('تثبيت الأبعاد وطلب تسعير رسمي', 'Lock Dimensions & Request Quote', '锁定尺寸并获取报价')}</span>
              <DirArrow className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs sm:text-sm text-slate-600">
                {tx(
                  'غيّر أبعاد الكرتونة أو عدد الطرود بالأسفل، وسيتفاعل مجسم الحاوية ثلاثي الأبعاد فوراً ليريك مساحة البضاعة الفعلية:',
                  'Adjust carton dimensions or package count below—the 3D WebGL container updates live to show exact space utilization:',
                  '修改下方纸箱尺寸或箱数，3D集装箱将实时更新空间占用：'
                )}
              </p>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tx('الطول (سم)', 'Length (cm)', '长 (cm)')}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={calcLength}
                    onChange={(e) => setCalcLength(e.target.value)}
                    className="w-full p-3 border rounded-xl font-black text-center text-navy-950 focus:border-gold-500 outline-none bg-slate-50 ltr-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tx('العرض (سم)', 'Width (cm)', '宽 (cm)')}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={calcWidth}
                    onChange={(e) => setCalcWidth(e.target.value)}
                    className="w-full p-3 border rounded-xl font-black text-center text-navy-950 focus:border-gold-500 outline-none bg-slate-50 ltr-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tx('الارتفاع (سم)', 'Height (cm)', '高 (cm)')}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={calcHeight}
                    onChange={(e) => setCalcHeight(e.target.value)}
                    className="w-full p-3 border rounded-xl font-black text-center text-navy-950 focus:border-gold-500 outline-none bg-slate-50 ltr-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tx('عدد الكراتين', 'Cartons Count', '总箱数')}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={calcCartons}
                    onChange={(e) => setCalcCartons(e.target.value)}
                    className="w-full p-3 border rounded-xl font-black text-center text-navy-950 focus:border-gold-500 outline-none bg-slate-50 ltr-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tx('الوزن الإجمالي (كجم)', 'Total Weight (kg)', '总毛重 (kg)')}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={calcWeight}
                    onChange={(e) => setCalcWeight(e.target.value)}
                    className="w-full p-3 border rounded-xl font-black text-center text-navy-950 focus:border-gold-500 outline-none bg-slate-50 ltr-num"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-slate-500 font-bold block">
                    {tx('الحجم الإجمالي المحسوب:', 'Calculated Total Volume:', '计算总体积:')}
                  </span>
                  <span className="text-3xl font-black text-navy-950 ltr-num">{currentCBM.toFixed(2)}</span>{' '}
                  <span className="text-xs font-black text-gold-600">CBM</span>
                </div>
                <div className={isRTL ? 'text-left' : 'text-right'}>
                  <span className="text-xs text-slate-500 font-bold block">
                    {tx(`النولون البحري الاسترشادي (${hub.name}):`, `Indicative Sea Freight (${hub.name}):`, `预计海运费 (${hub.name}):`)}
                  </span>
                  <span className="text-xl font-black text-emerald-600 font-mono ltr-num">
                    ~${Math.max(95, Math.round(currentCBM * hub.cbmSea)).toLocaleString()} USD
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <LazyViewport
                rootMargin="220px"
                fallback={
                  <div className="w-full h-[260px] rounded-3xl bg-[#071836]/70 border border-sky-400/20 animate-pulse flex items-center justify-center text-sky-200 text-xs font-bold">
                    {tx('جاري تجهيز محاكي الحاوية 3D...', 'Preparing 3D Container Simulator...')}
                  </div>
                }
              >
                <ContainerLoader3D
                  totalCBM={currentCBM}
                  cartonCount={parseInt(calcCartons) || 1}
                  weightKg={parseFloat(calcWeight) || 0}
                />
              </LazyViewport>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 🚚 DOMESTIC LAST-MILE COURIERS NETWORK (Port-to-Door Partners) */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="bg-gradient-to-r from-[#04122a] via-[#071f46] to-[#04122a] text-white rounded-3xl p-6 sm:p-8 border border-sky-400/25 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-gold-400 flex items-center gap-1.5">
                <Truck className="w-4 h-4" />
                {tx(
                  'شبكة التوصيل الداخلي المتكاملة (Port-to-Door Last Mile)',
                  'Integrated Domestic Last-Mile Courier Network (Port-to-Door)',
                  '港到门本地派送物流网络'
                )}
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1 flex items-center gap-2 flex-wrap">
                <span>
                  {tx(
                    'استلم بضاعتك عند باب مخزنك في',
                    'Doorstep Warehouse Delivery Across',
                    '全境送货到仓:'
                  )}
                </span>
                <CountryFlag code={selectedCountry} className="w-5 h-3.5" />
                <span>{hub.name}</span>
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              {(['EG', 'SA', 'AE'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedCountry(c)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
                    selectedCountry === c ? 'bg-gold-500 text-navy-950 font-black' : 'bg-navy-800 text-slate-300'
                  }`}
                >
                  <CountryFlag code={c} />
                  <span>{REGIONAL_HUBS[c].name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {couriers.map((cr) => (
              <div
                key={cr.id}
                className="rim-lit-card p-4 rounded-2xl flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-black text-white">
                      {lang === 'ar' ? cr.nameAr : cr.nameEn || cr.nameAr}
                    </h4>
                    <span className="text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-lg shrink-0">
                      {localizeLogisticsText(cr.estimatedDays, lang, 'sla')
                        .split(/(\d+\s*-\s*\d+|\d+)/g)
                        .map((part, idx) =>
                          /^\d/.test(part) ? (
                            <span key={idx} dir="ltr" className="ltr-num font-mono">
                              {part.replace(/\s*-\s*/g, '–')}
                            </span>
                          ) : (
                            <React.Fragment key={idx}>{part}</React.Fragment>
                          )
                        )}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1.5 line-clamp-2">
                    {localizeLogisticsText(cr.coverageZones, lang, 'zone')}
                  </p>
                </div>
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-gold-400 font-bold">
                  <span>{tx('تتبع موحد لباب المخزن', 'Unified Doorstep AWB', '一单到底追踪')}</span>
                  <span className="font-mono ltr-num">
                    {tx(`يبدأ من $${cr.baseFeeUSD}`, `From $${cr.baseFeeUSD}`, `$${cr.baseFeeUSD} 起`)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 🚢 11 SHIPPING STAGES TIMELINE */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-7">
          <span className="text-gold-300 font-bold text-xs uppercase tracking-wider block mb-1">
            {tx('شفافية مطلقة من المصدر للباب', 'END-TO-END TRANSPARENCY', '全程透明可视化')}
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white drop-shadow">
            {tx(
              '11 مرحلة موثقة بالصور والإشعارات التلقائية',
              '11 Documented Milestones with Automated Alerts',
              '11 个图文记录与自动通知节点'
            )}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SHIPPING_STAGES.map((s) => {
            const title = lang === 'en' ? s.titleEn : lang === 'zh' ? s.titleZh : s.titleAr;
            const desc =
              lang === 'ar' ? s.descriptionAr : (s as any).descriptionEn || s.titleEn;
            return (
              <motion.div
                key={s.index}
                whileHover={{ y: -4, scale: 1.01 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => router.push('/track?number=VS-2026-1001')}
                className="cursor-pointer rim-lit-card p-4 rounded-2xl flex items-start gap-3.5 transition"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-400/25 to-amber-500/10 border border-gold-400/45 text-gold-300 font-black flex items-center justify-center shrink-0 text-xs ltr-num shadow-[0_0_16px_rgba(251,191,36,0.2)]">
                  {s.index}
                </div>
                <div className="text-start">
                  <h4 className="text-xs sm:text-sm font-black text-white">{title}</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">{desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 🛡️ TRUST STRIPS: 4 QUICK SERVICE CARDS + STATS + CARRIER LOGOS (ABOVE FOOTER) */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6 pt-2">
        <div className="flex sm:grid sm:grid-cols-4 gap-2.5 sm:gap-3 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory -mx-1 px-1">
          <Link href="/quote" className="snap-start shrink-0 w-[44%] sm:w-auto rim-lit-card rounded-2xl sm:rounded-3xl p-3 sm:p-4 text-center group block">
            <div className="w-11 h-11 mx-auto rounded-2xl bg-gold-400/10 border border-gold-400/35 flex items-center justify-center mb-2 shadow-[0_0_22px_rgba(251,191,36,0.28)] group-hover:scale-110 transition-transform">
              <ModernSpeedBoltIcon className="w-6 h-6" />
            </div>
            <div className="text-xs sm:text-sm font-black text-white">
              {tx('سرعة في التسعير', 'Instant Quoting', '极速报价')}
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5">
              {tx('حاسبة نولون وحاويات', 'FCL & LCL Rates', '整柜拼箱运价')}
            </div>
          </Link>

          <Link href="/market" className="snap-start shrink-0 w-[44%] sm:w-auto rim-lit-card rounded-2xl sm:rounded-3xl p-3 sm:p-4 text-center group block">
            <div className="w-11 h-11 mx-auto rounded-2xl bg-emerald-400/10 border border-emerald-400/35 flex items-center justify-center mb-2 shadow-[0_0_22px_rgba(52,211,153,0.28)] group-hover:scale-110 transition-transform">
              <ModernCustomsShieldIcon className="w-6 h-6" />
            </div>
            <div className="text-xs sm:text-sm font-black text-white">
              {tx('شحن وتوريد آمن', 'Verified & Insured', '安全验货保障')}
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5">
              {tx('فحص مصنعي ومخازن', 'EG • SA • AE Stock', '埃 • 沙 • 阿现货')}
            </div>
          </Link>

          <Link href="/track" className="snap-start shrink-0 w-[44%] sm:w-auto rim-lit-card rounded-2xl sm:rounded-3xl p-3 sm:p-4 text-center group block">
            <div className="w-11 h-11 mx-auto rounded-2xl bg-sky-400/10 border border-sky-400/35 flex items-center justify-center mb-2 shadow-[0_0_22px_rgba(56,189,248,0.32)] group-hover:scale-110 transition-transform">
              <ModernIsoCube3DIcon className="w-6 h-6" />
            </div>
            <div className="text-xs sm:text-sm font-black text-white">
              {tx('شحن وتتبع 3D', '3D Live Tracking', '3D全景追踪')}
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5">
              {tx('قمر صناعي لـ 11 مرحلة', '11 Satellite Stages', '11节点卫星雷达')}
            </div>
          </Link>

          <a
            href="https://wa.me/201000000001"
            target="_blank"
            rel="noopener noreferrer"
            className="snap-start shrink-0 w-[44%] sm:w-auto rim-lit-card rounded-2xl sm:rounded-3xl p-3 sm:p-4 text-center group block"
          >
            <div className="w-11 h-11 mx-auto rounded-2xl bg-amber-400/10 border border-amber-400/35 flex items-center justify-center mb-2 shadow-[0_0_22px_rgba(245,158,11,0.28)] group-hover:scale-110 transition-transform">
              <ModernConcierge24Icon className="w-6 h-6" />
            </div>
            <div className="text-xs sm:text-sm font-black text-white font-mono ltr-num">24/7</div>
            <div className="text-[10px] text-slate-300 mt-0.5">
              {tx('دعم فني بالصين والمنطقة', 'China & MENA Desks', '全天候专线客服')}
            </div>
          </a>
        </div>

        <CarrierPartnersStrip />
      </section>

      <TrackingBarcodeScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(num) => {
          setQuickTrackingNumber(num);
          router.push(`/track?number=${encodeURIComponent(num)}`);
        }}
      />
    </div>
  );
}
