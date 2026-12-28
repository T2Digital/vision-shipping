'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Factory,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Ship,
  ShoppingBag,
  Star,
  Truck,
  Weight,
  Zap,
  Share2,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { useToast } from '@/components/ui/ToastProvider';
import CountryFlag from '@/components/ui/CountryFlag';
import ShareWhatsAppButton from '@/components/ui/ShareWhatsAppButton';
import ProductCard3D from '@/components/three/ProductCard3D';

const COUNTRY_META = {
  EG: { nameAr: 'مصر', nameEn: 'Egypt', currency: 'EGP', rate: 50.25, cbmSea: 145 },
  SA: { nameAr: 'السعودية', nameEn: 'Saudi Arabia', currency: 'SAR', rate: 3.75, cbmSea: 130 },
  AE: { nameAr: 'الإمارات', nameEn: 'UAE', currency: 'AED', rate: 3.67, cbmSea: 115 },
} as const;

export default function ProductDetailPage() {
  const params = useParams<{ sku: string }>();
  const router = useRouter();
  const { tx, lang, isRTL } = useTranslation();
  const { toast } = useToast();
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const [product, setProduct] = useState<any>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [country, setCountry] = useState<'EG' | 'SA' | 'AE'>('EG');
  const [qty, setQty] = useState(5);
  const [mode, setMode] = useState<'LOCAL_STOCK' | 'CHINA_IMPORT'>('LOCAL_STOCK');
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    const sku = params?.sku;
    if (!sku) return;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(sku)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.product) {
          setProduct(data.product);
          setRelated(data.related || []);
          setQty(data.product.moq || 1);
          const egStock = data.product.stockEgypt || 0;
          setMode(egStock >= (data.product.moq || 1) ? 'LOCAL_STOCK' : 'CHINA_IMPORT');
        }
      })
      .finally(() => setLoading(false));
  }, [params?.sku]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 space-y-6">
        <div className="h-96 rounded-3xl rim-lit-card animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="rim-lit-card rounded-3xl p-8 text-white space-y-4">
          <Package className="w-12 h-12 text-gold-400 mx-auto" />
          <h1 className="text-xl font-black">{tx('المنتج غير متوفر', 'Product Not Found')}</h1>
          <Link
            href="/market"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs"
          >
            <BackArrow className="w-4 h-4" />
            <span>{tx('العودة لمتجر المصانع', 'Back to Marketplace')}</span>
          </Link>
        </div>
      </div>
    );
  }

  const cMeta = COUNTRY_META[country];
  const localStock =
    country === 'SA' ? product.stockSaudi : country === 'AE' ? product.stockUAE : product.stockEgypt;
  const tiers: Array<{ minQty: number; priceUSD: number }> = Array.isArray(product.tiers)
    ? product.tiers
    : [];

  let unitPriceUSD = product.basePriceUSD;
  if (tiers.length > 0) {
    const sorted = [...tiers].sort((a, b) => b.minQty - a.minQty);
    const match = sorted.find((t) => qty >= t.minQty);
    if (match) unitPriceUSD = match.priceUSD;
  }

  const totalCBM = Math.round(product.unitVolumeCBM * qty * 100) / 100;
  const totalKg = Math.round(product.unitWeightKg * qty * 10) / 10;
  const subtotalUSD = Math.round(unitPriceUSD * qty);
  const seaFreightUSD =
    mode === 'CHINA_IMPORT' ? Math.max(45, Math.round(Math.max(0.3, totalCBM) * cMeta.cbmSea)) : 0;
  const customsEstUSD = mode === 'CHINA_IMPORT' ? Math.round(subtotalUSD * 0.08) : 0;
  const totalLandedUSD = subtotalUSD + seaFreightUSD + customsEstUSD;
  const totalLandedLocal = Math.round(totalLandedUSD * cMeta.rate);

  const images: string[] =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : ['/assets/products/solar-inverter-6kw.jpg'];

  const title = lang === 'ar' ? product.titleAr : product.titleEn || product.titleAr;
  const desc = lang === 'ar' ? product.descriptionAr : product.descriptionEn || product.descriptionAr;
  const unitName = lang === 'ar' ? product.unitNameAr || 'قطعة' : product.unitNameEn || 'Unit';
  const supplier = product.supplier;

  const whatsappText = encodeURIComponent(
    `مرحباً VISION SHIPPING، أرغب في الاستفسار وطلب عرض توريد للمنتج:\n• ${product.titleAr}\n• SKU: ${product.sku}\n• الكمية: ${qty} ${unitName}\n• الوجهة: ${cMeta.nameAr}\n• النمط: ${mode === 'LOCAL_STOCK' ? 'مخزون محلي' : 'استيراد من المصنع'}`
  );

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      toast(tx('تم نسخ رابط المنتج', 'Product link copied'), title, 'gold');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-10 pb-28 sm:pb-16 text-white">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/market" className="hover:text-gold-300 transition flex items-center gap-1 font-bold">
            <BackArrow className="w-4 h-4" />
            <span>{tx('متجر المصانع', 'Marketplace')}</span>
          </Link>
          <span className="text-slate-500">/</span>
          {supplier && (
            <>
              <Link
                href={`/market/supplier/${encodeURIComponent(supplier.code)}`}
                className="hover:text-gold-300 transition font-bold"
              >
                {lang === 'ar' ? supplier.nameAr : supplier.nameEn}
              </Link>
              <span className="text-slate-500">/</span>
            </>
          )}
          <span className="font-mono text-gold-300 ltr-num">{product.sku}</span>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="px-3 py-1.5 rounded-full rim-lit-capsule text-sky-100 hover:text-gold-300 flex items-center gap-1.5 font-bold"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{tx('مشاركة الرابط', 'Share')}</span>
        </button>
      </div>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Image Showcase */}
        <div className="lg:col-span-5 space-y-3">
          <div className="rim-lit-card rounded-3xl overflow-hidden aspect-square bg-[#030C20] relative">
            <img
              src={images[activeImage] || images[0]}
              alt={title}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 start-4 px-3 py-1 rounded-full rim-lit-capsule text-[11px] font-black text-gold-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{tx('فحص مصنعي معتمد 100%', '100% Factory Audited')}</span>
            </div>
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`w-16 h-16 rounded-2xl overflow-hidden border-2 shrink-0 transition ${
                    activeImage === i ? 'border-gold-400' : 'border-sky-400/20 opacity-70'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Supplier Identity Card */}
          {supplier && (
            <Link
              href={`/market/supplier/${encodeURIComponent(supplier.code)}`}
              className="block rim-lit-card rounded-3xl p-5 hover:border-gold-400/70 transition space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-gold-400 shrink-0">
                    <Factory className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-black text-emerald-300 block">
                      {tx('المصنع المورّد المعتمد', 'Verified Partner Factory')}
                    </span>
                    <h3 className="text-sm font-black text-white truncate">
                      {lang === 'ar' ? supplier.nameAr : supplier.nameEn}
                    </h3>
                    <div className="flex items-center gap-2 text-[11px] text-slate-300 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gold-400" />
                        {supplier.city}
                      </span>
                      <span className="inline-flex items-center gap-1 text-gold-300 font-mono ltr-num">
                        <Star className="w-3 h-3 fill-gold-400 text-gold-400" />
                        {supplier.rating}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-gold-400/15 border border-gold-400/40 text-gold-300 shrink-0">
                  {tx('صفحة المصنع', 'Factory Profile')}
                </span>
              </div>
            </Link>
          )}
        </div>

        {/* Commercial Order & Landed Cost Panel */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rim-lit-card rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-200 font-mono font-bold ltr-num">
                  SKU: {product.sku}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-bold">
                  {localStock > 0
                    ? tx(`متوفر محلياً (${localStock} ${unitName})`, `In Stock (${localStock})`)
                    : tx(`توريد مصنعي (${product.factoryLeadDays} أيام)`, `Lead Time ${product.factoryLeadDays}d`)}
                </span>
              </div>
              <h1 className="text-xl sm:text-3xl font-black text-white leading-snug">{title}</h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{desc}</p>
            </div>

            {/* Destination Country Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-300">
                {tx('دولة التسليم والعملة:', 'Destination:')}
              </span>
              {(['EG', 'SA', 'AE'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCountry(c)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition ${
                    country === c
                      ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black'
                      : 'rim-lit-capsule text-slate-200 hover:text-white'
                  }`}
                >
                  <CountryFlag code={c} className="w-4 h-3" />
                  <span>{lang === 'ar' ? COUNTRY_META[c].nameAr : COUNTRY_META[c].nameEn}</span>
                </button>
              ))}
            </div>

            {/* Wholesale Tier Pricing */}
            {tiers.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-black text-gold-300 block">
                  {tx('شرائح أسعار الجملة (اضغط لاختيار الكمية):', 'Wholesale Tier Pricing:')}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {tiers.map((t, idx) => {
                    const active = unitPriceUSD === t.priceUSD;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setQty(t.minQty)}
                        className={`p-3 rounded-2xl border text-center transition ${
                          active
                            ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 border-gold-300 font-black shadow-lg'
                            : 'bg-[#041028]/80 border-sky-400/25 text-slate-200 hover:border-gold-400/60'
                        }`}
                      >
                        <div className="text-[10px] opacity-85">
                          +{t.minQty} {unitName}
                        </div>
                        <div className="text-base sm:text-lg font-mono font-black ltr-num">
                          ${t.priceUSD}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Fulfillment Mode + Qty */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={localStock === 0}
                onClick={() => setMode('LOCAL_STOCK')}
                className={`p-3.5 rounded-2xl border text-start transition flex items-start gap-2.5 ${
                  mode === 'LOCAL_STOCK'
                    ? 'bg-emerald-500/20 border-emerald-400 text-white'
                    : localStock === 0
                    ? 'bg-[#041028]/40 border-white/10 text-slate-500 cursor-not-allowed'
                    : 'bg-[#041028]/70 border-sky-400/20 text-slate-300 hover:border-sky-400/50'
                }`}
              >
                <Zap className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-black">{tx('تسليم محلي فوري', 'Fast Local Stock')}</div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    {tx('من مخازننا خلال 24–72 ساعة', 'Dispatched locally in 1–3 days')}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('CHINA_IMPORT')}
                className={`p-3.5 rounded-2xl border text-start transition flex items-start gap-2.5 ${
                  mode === 'CHINA_IMPORT'
                    ? 'bg-sky-500/20 border-sky-400 text-white'
                    : 'bg-[#041028]/70 border-sky-400/20 text-slate-300 hover:border-sky-400/50'
                }`}
              >
                <Ship className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-black">{tx('استيراد مباشر من الصين', 'China Factory Direct')}</div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    {tx('شامل الشحن البحري + تتبع 11 مرحلة', 'Includes sea freight + 11-stage tracking')}
                  </div>
                </div>
              </button>
            </div>

            {/* Quantity & Logistics Specs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center bg-[#030D24]/80 p-4 rounded-2xl border border-sky-400/20">
              <div>
                <span className="text-[10px] text-slate-400 block mb-1">
                  {tx(`الكمية (أقل طلب: ${product.moq})`, `Quantity (MOQ: ${product.moq})`)}
                </span>
                <div dir="ltr" className="flex items-center border border-sky-400/30 bg-[#041028] rounded-xl overflow-hidden w-32">
                  <button
                    type="button"
                    onClick={() => setQty(Math.max(product.moq || 1, qty - 5))}
                    className="px-3 py-2 text-gold-300 font-black hover:bg-white/10"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={product.moq || 1}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full text-center bg-transparent text-sm font-black text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQty(qty + 5)}
                    className="px-3 py-2 text-gold-300 font-black hover:bg-white/10"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <Boxes className="w-4 h-4 text-gold-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block">{tx('الحجم الكلي', 'Total Volume')}</span>
                  <strong className="font-mono text-white ltr-num">{totalCBM} CBM</strong>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <Weight className="w-4 h-4 text-sky-300 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block">{tx('الوزن القائم', 'Gross Weight')}</span>
                  <strong className="font-mono text-white ltr-num">{totalKg} KG</strong>
                </div>
              </div>
            </div>

            {/* Landed Cost Breakdown */}
            <div className="rounded-2xl bg-[#041433]/85 border border-gold-400/30 p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>{tx(`قيمة البضاعة (${qty} × $${unitPriceUSD})`, `Subtotal (${qty} × $${unitPriceUSD})`)}</span>
                <span className="font-mono text-white ltr-num">${subtotalUSD.toLocaleString()}</span>
              </div>
              {mode === 'CHINA_IMPORT' && (
                <>
                  <div className="flex justify-between text-slate-300">
                    <span>{tx('الشحن البحري التقديري', 'Est. Sea Freight')}</span>
                    <span className="font-mono text-sky-300 ltr-num">${seaFreightUSD.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{tx('رسوم تخليص وجمرك تقديرية (8%)', 'Est. Customs & Clearance (8%)')}</span>
                    <span className="font-mono text-sky-300 ltr-num">${customsEstUSD.toLocaleString()}</span>
                  </div>
                </>
              )}
              <div className="border-t border-sky-400/20 pt-2.5 flex items-baseline justify-between">
                <span className="font-black text-white">{tx('الإجمالي التقديري الواصل', 'Estimated Total')}</span>
                <div className="text-end">
                  <span className="text-2xl font-black text-gold-300 font-mono ltr-num">
                    {totalLandedLocal.toLocaleString()} {cMeta.currency}
                  </span>
                  <span className="block text-[10px] text-slate-300 font-mono ltr-num">
                    ≈ ${totalLandedUSD.toLocaleString()} USD
                  </span>
                </div>
              </div>
            </div>

            {/* Primary CTAs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href={`/market?add=${encodeURIComponent(product.sku)}&qty=${qty}`}
                className="py-3.5 px-5 rounded-2xl bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 text-navy-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-gold-glow hover:scale-[1.01] transition"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{tx('إتمام الطلب عبر سلة التوريد', 'Order via Supply Cart')}</span>
              </Link>

              <a
                href={`https://wa.me/201000000001?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3.5 px-5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{tx('اطلب عرض سعر فوري واتساب', 'Instant WhatsApp RFQ')}</span>
              </a>
            </div>

            <ShareWhatsAppButton
              title={product.titleAr || product.titleEn}
              message={`${product.titleAr || product.titleEn} (${product.sku}) — من مصانع الصين عبر VISION SHIPPING`}
              className="w-full py-2.5 rounded-2xl"
            />

            <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] text-slate-300 text-center">
              <div className="flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{tx('ضمان مطابقة المواصفات', 'QC Verified')}</span>
              </div>
              <div className="flex items-center justify-center gap-1">
                <Truck className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                <span>{tx('توصيل لباب المخزن', 'Doorstep Delivery')}</span>
              </div>
              <div className="flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>{tx('شهادات CE / SABER', 'CE / SABER Ready')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg sm:text-2xl font-black text-white">
            {tx('منتجات أخرى قد تهمك من مصانعنا', 'Related Factory Products')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {related.slice(0, 3).map((rp) => (
              <ProductCard3D
                key={rp.id}
                product={rp}
                countryCode={country}
                currencyInfo={{
                  currency: cMeta.currency,
                  rate: cMeta.rate,
                  cbmSeaRateUSD: cMeta.cbmSea,
                }}
                onAddToCart={() => router.push('/market')}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
