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
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { SHIPPING_STAGES } from '@/lib/stages';
import ProductCard3D from '@/components/three/ProductCard3D';
import { localizeLogisticsText } from '@/lib/three-cleanup';
import SpotlightCard from '@/components/futuristic/SpotlightCard';
import CountryFlag from '@/components/ui/CountryFlag';
import { motion } from 'framer-motion';

const CobeRealGlobe = dynamic(() => import('@/components/futuristic/CobeRealGlobe'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[340px] sm:h-[395px] rounded-3xl bg-navy-900/50 border border-navy-800 flex items-center justify-center text-gold-400 text-xs font-bold animate-pulse">
      Loading Real-World 3D Continents Globe...
    </div>
  ),
});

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
      flag: '🇪🇬',
      name: tx('مصر', 'Egypt', '埃及'),
      ports: tx('السخنة • الإسكندرية • بورسعيد', 'Sokhna • Alexandria • Port Said', '苏赫奈 • 亚历山大 • 塞得港'),
      currency: 'EGP',
      rate: 50.25,
      cbmSea: 145,
    },
    SA: {
      flag: '🇸🇦',
      name: tx('السعودية', 'Saudi Arabia', '沙特'),
      ports: tx('جدة الإسلامي • الدمام', 'Jeddah Islamic • Dammam', '吉达 • 达曼'),
      currency: 'SAR',
      rate: 3.75,
      cbmSea: 130,
    },
    AE: {
      flag: '🇦🇪',
      name: tx('الإمارات', 'UAE', '阿联酋'),
      ports: tx('ميناء جبل علي • خليفة', 'Jebel Ali • Khalifa Port', '杰贝阿里 • 哈利法港'),
      currency: 'AED',
      rate: 3.67,
      cbmSea: 115,
    },
  };

  const [activeWorld, setActiveWorld] = useState<'FREIGHT' | 'MARKET'>('FREIGHT');
  const [selectedCountry, setSelectedCountry] = useState<'EG' | 'SA' | 'AE'>('EG');
  const [quickTrackingNumber, setQuickTrackingNumber] = useState('');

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
    }
  };

  const hub = REGIONAL_HUBS[selectedCountry];
  const currentCBM = calculateCBMNumber();

  return (
    <div className="space-y-10 sm:space-y-14 pb-28 sm:pb-14">
      {/* ========================================================================= */}
      {/* 🌐 ULTRA-PREMIUM 3D DUAL-WORLD HERO (Split Interactive Portal + 3D Globe) */}
      {/* ========================================================================= */}
      <section className="relative overflow-hidden aurora-hero-bg text-white pt-6 pb-12 sm:pt-10 sm:pb-16 px-4 sm:px-6 lg:px-8 border-b border-navy-800">
        <div
          className={`pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-20 transition-colors duration-700 ${
            activeWorld === 'MARKET' ? 'bg-emerald-500' : 'bg-gold-500'
          }`}
        />
        <div className="pointer-events-none absolute -bottom-28 -left-24 w-96 h-96 rounded-full bg-sky-500 blur-3xl opacity-15" />

        <div className="max-w-7xl mx-auto relative z-10 space-y-8">
          {/* Top Morphing Dual-World Switcher Pill */}
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="inline-flex p-1.5 rounded-2xl bg-navy-900/90 backdrop-blur-xl border border-gold-500/35 shadow-2xl">
              <button
                type="button"
                onClick={() => setActiveWorld('FREIGHT')}
                className={`px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 ${
                  activeWorld === 'FREIGHT'
                    ? 'bg-gradient-to-r from-gold-500 to-amber-400 text-navy-950 shadow-lg scale-[1.02]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Ship className="w-4 h-4" />
                <span>{tx('الشحن البحري والتخليص', 'Sea Freight & Customs', '海运与清关')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveWorld('MARKET')}
                className={`px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 ${
                  activeWorld === 'MARKET'
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-navy-950 shadow-lg scale-[1.02]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{tx('متجر المصانع والاستيراد', 'Factory Store & Sourcing', '工厂直采商城')}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-navy-950 text-gold-400 font-mono">
                  {tx('جديد', 'NEW', '新')}
                </span>
              </button>
            </div>
          </div>

          {/* Main Split Grid: Text/Controls + Interactive 3D Globe */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-start">
              <div className="inline-flex flex-wrap items-center gap-2 bg-navy-900/80 border border-navy-700 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold text-slate-200">
                <Globe2 className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                <span className="inline-flex items-center gap-1.5">
                  <span>{tx('الممر التجاري المباشر: الصين', 'Direct Trade Corridor: China', '直航贸易走廊：中国')}</span>
                  <CountryFlag code="CN" />
                  <span>{isRTL ? '⬅' : '➔'}</span>
                  <CountryFlag code={selectedCountry} />
                  <span>{hub.name}</span>
                  <span className="opacity-85">— {hub.ports}</span>
                </span>
              </div>

              {activeWorld === 'FREIGHT' ? (
                <>
                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
                    {tx('منظومة الشحن البحري الذكية', 'Smart Maritime Freight Ecosystem', '智能海运物流生态系统')}{' '}
                    <span className="gold-foil-text block sm:inline">
                      {tx('من مصانع الصين لباب مخزنك', 'From China Factories to Your Doorstep', '从中国工厂直达您的仓库')}
                    </span>
                  </h1>

                  <p className="text-slate-300 text-xs sm:text-base leading-relaxed max-w-2xl mx-auto lg:mx-0">
                    {tx(
                      'شحن حاويات كاملة وجزئي (FCL/LCL) لموانئ مصر والسعودية والإمارات، تتبع حي عبر 11 مرحلة، تخليص جمركي معتمد، وربط مباشر مع شركات الشحن الداخلي لتسليم بضاعتك لبابك.',
                      'Full-container & consolidated LCL shipping to Egypt, Saudi Arabia & UAE ports—featuring 11-stage live telemetry, customs clearance, and integrated domestic last-mile couriers.',
                      '提供至埃及、沙特、阿联酋港口的整柜/拼箱海运，11阶段实时追踪、专业清关及本地最后一公里派送。'
                    )}
                  </p>

                  {/* Quick Tracking Bar */}
                  <div className="max-w-xl mx-auto lg:mx-0">
                    <form
                      onSubmit={handleTrackSubmit}
                      className="flex items-center shadow-2xl rounded-2xl overflow-hidden border-2 border-gold-500/50 focus-within:border-gold-400 transition bg-white text-slate-900 p-1.5"
                    >
                      <input
                        type="text"
                        placeholder={tx(
                          'أدخل رقم الشحنة للتتبع الحي (مثال: \u2066VS-2026-1001\u2069)',
                          'Enter Tracking No. (e.g. VS-2026-1001)',
                          '输入运单号 (例如: VS-2026-1001)'
                        )}
                        value={quickTrackingNumber}
                        onChange={(e) => setQuickTrackingNumber(e.target.value)}
                        dir={quickTrackingNumber ? 'ltr' : undefined}
                        className="w-full py-2.5 px-3 text-xs sm:text-sm outline-none font-bold text-navy-950 placeholder:text-slate-400"
                      />
                      <button
                        type="submit"
                        className="bg-navy-950 hover:bg-navy-900 text-gold-400 font-black px-5 py-3 rounded-xl text-xs sm:text-sm transition flex items-center gap-1.5 shrink-0 shadow-md active:scale-95"
                      >
                        <span>{tx('تتبع 3D', 'Track 3D', '3D追踪')}</span>
                        <DirArrow className="w-3.5 h-3.5" />
                      </button>
                    </form>

                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mt-2.5 text-[11px] text-slate-400">
                      <span>{tx('تجربة فورية:', 'Live Demos:', '实时演示:')}</span>
                      <button
                        type="button"
                        onClick={() => router.push('/track?number=VS-2026-1001')}
                        className="px-2.5 py-0.5 rounded-lg bg-navy-800/80 border border-gold-500/30 text-gold-400 font-mono font-bold hover:bg-navy-800"
                      >
                        <span className="ltr-num">VS-2026-1001</span> ({tx('البحر الأحمر', 'Red Sea Transit', '红海航行')})
                      </button>
                      <button
                        type="button"
                        onClick={() => router.push('/track?number=VS-2026-1002')}
                        className="px-2.5 py-0.5 rounded-lg bg-navy-800/80 border border-emerald-500/30 text-emerald-300 font-mono font-bold hover:bg-navy-800"
                      >
                        <span className="ltr-num">VS-2026-1002</span> ({tx('توصيل داخلي', 'Last-Mile Courier', '国内派送')})
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
                    {tx('تسوّق واستورد منتجات', 'Source & Import Directly from', '直接采购与进口')}{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-gold-400">
                      {tx('موردينا المعتمدين بالصين', 'Our Contracted China Factories', '中国认证签约工厂')}
                    </span>
                  </h1>

                  <p className="text-slate-300 text-xs sm:text-base leading-relaxed max-w-2xl mx-auto lg:mx-0">
                    {tx(
                      `وفّر عناء السفر والبحث! تعاقدنا مع أقوى مصانع الصين وفحصنا خطوط إنتاجها لنوفر لك منتجاتها بمخزون فوري في ${hub.name} أو بتوريد مصنعي شامل الشحن والتوصيل بعملة (${hub.currency}).`,
                      `Skip travel and middlemen! Order verified factory products from local ready-stock in ${hub.name} or factory-direct import priced transparently in ${hub.currency}—including sea freight & doorstep delivery.`
                    )}
                  </p>

                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                    <Link
                      href="/market"
                      className="py-3.5 px-7 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-navy-950 font-black text-xs sm:text-sm shadow-xl transition flex items-center gap-2 active:scale-95"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span className="inline-flex items-center gap-1.5">
                        <span>
                          {tx(
                            'ادخل معرض المصانع المتكامل',
                            'Explore Factory Marketplace',
                            '进入工厂商城'
                          )}
                        </span>
                        <CountryFlag code={selectedCountry} />
                        <span>({hub.name})</span>
                      </span>
                      <DirArrow className="w-4 h-4" />
                    </Link>

                    <Link
                      href="/quote"
                      className="py-3.5 px-5 rounded-2xl bg-navy-900 hover:bg-navy-800 border border-navy-700 text-gold-400 font-bold text-xs sm:text-sm transition"
                    >
                      {tx('أو اشحن بضاعتك الخاصة', 'Or Ship Your Own Cargo', '或托运自有货物')}
                    </Link>
                  </div>
                </>
              )}

              {/* 4 Quick Dual-Ecosystem Spotlight Bento Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 text-start">
                <SpotlightCard spotlightColor="rgba(251, 191, 36, 0.28)">
                  <Link href="/quote" className="block p-3.5 h-full group">
                    <Calculator className="w-5 h-5 text-gold-400 mb-1.5 group-hover:scale-110 transition-transform" />
                    <div className="text-xs font-black text-white">{tx('طلب عرض سعر', 'Request Quote', '申请报价')}</div>
                    <div className="text-[10px] text-slate-400">{tx('حاسبة نولون وحاويات', 'FCL & LCL Rates', '整柜拼箱运价')}</div>
                  </Link>
                </SpotlightCard>

                <SpotlightCard spotlightColor="rgba(52, 211, 153, 0.28)">
                  <Link href="/market" className="block p-3.5 h-full group">
                    <ShoppingBag className="w-5 h-5 text-emerald-400 mb-1.5 group-hover:scale-110 transition-transform" />
                    <div className="text-xs font-black text-white">{tx('متجر الموردين', 'Supplier Store', '供应商商城')}</div>
                    <div className="text-[10px] text-slate-400">{tx('مصر • السعودية • الإمارات', 'EG • SA • AE Stock', '埃 • 沙 • 阿现货')}</div>
                  </Link>
                </SpotlightCard>

                <SpotlightCard spotlightColor="rgba(56, 189, 248, 0.28)">
                  <Link href="/track" className="block p-3.5 h-full group">
                    <Truck className="w-5 h-5 text-sky-400 mb-1.5 group-hover:scale-110 transition-transform" />
                    <div className="text-xs font-black text-white">{tx('تتبع 3D باللمس', '3D Touch Radar', '3D触控追踪')}</div>
                    <div className="text-[10px] text-slate-400">{tx('خريطة الموانئ والمراحل', 'Live GIS Globe', '港口航线雷达')}</div>
                  </Link>
                </SpotlightCard>

                <SpotlightCard spotlightColor="rgba(245, 158, 11, 0.28)">
                  <a
                    href="https://wa.me/201000000001"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3.5 h-full group"
                  >
                    <Headphones className="w-5 h-5 text-amber-400 mb-1.5 group-hover:scale-110 transition-transform" />
                    <div className="text-xs font-black text-white">{tx('دعم فوري 24/7', '24/7 Support', '24/7 客服')}</div>
                    <div className="text-[10px] text-slate-400">{tx('مكاتبنا بالصين والمنطقة', 'China & MENA Desks', '中国与中东团队')}</div>
                  </a>
                </SpotlightCard>
              </div>
            </div>

            {/* Interactive Real-Continents 3D COBE Trade Globe */}
            <div className="lg:col-span-5">
              <CobeRealGlobe
                activeWorld={activeWorld}
                selectedCountry={selectedCountry}
                onSelectCountry={(c) => setSelectedCountry(c)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 🛍️ REGIONAL SUPPLIER SHOWCASE STRIP */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-black text-emerald-600 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-gold-500" />
              <span>
                {tx(
                  'منتجات الموردين المتعاقدين • متوفرة للتوريد إلى',
                  'Contracted Factory Products • Ready for',
                  '签约工厂精选产品 • 支持发往'
                )}
              </span>
              <CountryFlag code={selectedCountry} />
              <span>{hub.name}</span>
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-navy-950 mt-1">
              {tx(
                `أقوى فرص الاستيراد والتجارة الجاهزة بعملة (${hub.currency})`,
                `Top Wholesale & Import Opportunities in ${hub.currency}`,
                `热门批发与进口货源 (${hub.currency})`
              )}
            </h2>
          </div>

          <Link
            href="/market"
            className="py-2.5 px-5 rounded-2xl bg-navy-950 hover:bg-navy-900 text-gold-400 font-black text-xs shadow-md transition inline-flex items-center gap-2 self-start sm:self-auto"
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
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-navy-950 text-white p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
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
              <ContainerLoader3D
                totalCBM={currentCBM}
                cartonCount={parseInt(calcCartons) || 1}
                weightKg={parseFloat(calcWeight) || 0}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 🚚 DOMESTIC LAST-MILE COURIERS NETWORK (Port-to-Door Partners) */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 border border-navy-800 shadow-xl space-y-5">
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
                className="bg-navy-900/80 border border-navy-700/80 p-4 rounded-2xl flex flex-col justify-between gap-3"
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
                  <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2">
                    {localizeLogisticsText(cr.coverageZones, lang, 'zone')}
                  </p>
                </div>
                <div className="pt-2 border-t border-navy-800 flex items-center justify-between text-[11px] text-gold-400 font-bold">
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
          <span className="text-gold-600 font-bold text-xs uppercase tracking-wider block mb-1">
            {tx('شفافية مطلقة من المصدر للباب', 'END-TO-END TRANSPARENCY', '全程透明可视化')}
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-navy-950">
            {tx(
              '11 مرحلة موثقة بالصور والإشعارات التلقائية',
              '11 Documented Milestones with Automated Alerts',
              '11 个图文记录与自动通知节点'
            )}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SHIPPING_STAGES.map((s) => {
            const title = lang === 'en' ? s.titleEn : lang === 'zh' ? s.titleZh : s.titleAr;
            const desc =
              lang === 'ar'
                ? s.descriptionAr
                : (s as any).descriptionEn || s.titleEn;
            return (
              <motion.div
                key={s.index}
                whileHover={{ y: -4, scale: 1.01 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => router.push('/track?number=VS-2026-1001')}
                className="cursor-pointer bg-white p-4 rounded-2xl border border-slate-200 flex items-start gap-3 hover:border-gold-500/70 hover:shadow-lg transition"
              >
                <div className="w-8 h-8 rounded-xl bg-navy-950 text-gold-400 font-black flex items-center justify-center shrink-0 text-xs ltr-num">
                  {s.index}
                </div>
                <div className="text-start">
                  <h4 className="text-xs sm:text-sm font-bold text-navy-950">{title}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
