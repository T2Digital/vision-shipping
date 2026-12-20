'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, ShoppingBag, Boxes, Zap, Ship, MapPin } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { localizeLogisticsText } from '@/lib/three-cleanup';

interface ProductCard3DProps {
  product: any;
  countryCode: 'EG' | 'SA' | 'AE';
  currencyInfo: { currency: string; rate: number; cbmSeaRateUSD: number };
  onAddToCart: (product: any, qty: number, mode: 'LOCAL_STOCK' | 'CHINA_IMPORT') => void;
}

export default function ProductCard3D({
  product,
  countryCode,
  currencyInfo,
  onAddToCart,
}: ProductCard3DProps) {
  const { tx, lang, isRTL } = useTranslation();

  const localStock =
    countryCode === 'SA'
      ? product.stockSaudi || 0
      : countryCode === 'AE'
      ? product.stockUAE || 0
      : product.stockEgypt || 0;

  const [qty, setQty] = useState<number>(product.moq || 5);
  const [fulfillmentMode, setFulfillmentMode] = useState<'LOCAL_STOCK' | 'CHINA_IMPORT'>(
    localStock >= (product.moq || 1) ? 'LOCAL_STOCK' : 'CHINA_IMPORT'
  );
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glareX: 50, glareY: 50, hovering: false });

  const tiers: Array<{ minQty: number; priceUSD: number }> = Array.isArray(product.tiers) ? product.tiers : [];
  let unitPriceUSD = product.basePriceUSD;
  if (tiers.length > 0) {
    const sorted = [...tiers].sort((a, b) => b.minQty - a.minQty);
    const match = sorted.find((t) => qty >= t.minQty);
    if (match) unitPriceUSD = match.priceUSD;
  }

  const seaSharePerUnitUSD =
    fulfillmentMode === 'CHINA_IMPORT'
      ? Math.round(product.unitVolumeCBM * currencyInfo.cbmSeaRateUSD * 100) / 100
      : 0;
  const landedUnitUSD = Math.round((unitPriceUSD + seaSharePerUnitUSD) * 100) / 100;
  const landedUnitLocal = Math.round(landedUnitUSD * currencyInfo.rate);
  const imageUrl =
    (Array.isArray(product.images) && product.images[0]) ||
    'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 12;
    const rx = (0.5 - py) * 10;
    setTilt({ rx, ry, glareX: px * 100, glareY: py * 100, hovering: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50, hovering: false });
  };

  const countryName =
    countryCode === 'SA'
      ? tx('السعودية', 'Saudi Arabia', '沙特')
      : countryCode === 'AE'
      ? tx('الإمارات', 'UAE', '阿联酋')
      : tx('مصر', 'Egypt', '埃及');

  const displayTitle = lang === 'ar' ? product.titleAr : product.titleEn || product.titleAr;
  const displayDesc =
    lang === 'ar'
      ? product.descriptionAr
      : product.descriptionEn || localizeLogisticsText(product.descriptionAr, lang);
  const displayCity = localizeLogisticsText(product.supplier?.city || 'Shenzhen', lang);
  const unitName = lang === 'ar' ? product.unitNameAr || 'كرتونة' : product.unitNameEn || 'Carton';
  const badgeText =
    lang === 'ar'
      ? product.supplier?.contractBadge || 'مصنع متعاقد ومفحوص'
      : 'Verified Contracted Factory';

  return (
    <div className="perspective-1000 h-full">
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: tilt.hovering
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-4px)`
            : 'rotateX(0deg) rotateY(0deg)',
          transition: tilt.hovering ? 'transform 80ms ease-out' : 'transform 400ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
        className="preserve-3d relative rim-lit-card rounded-3xl hover:border-gold-400/75 shadow-2xl overflow-hidden flex flex-col justify-between h-full group text-white"
      >
        {tilt.hovering && (
          <div
            className="pointer-events-none absolute inset-0 z-20 opacity-25 transition-opacity"
            style={{
              background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(252,211,77,0.55), transparent 55%)`,
            }}
          />
        )}

        <div>
          {/* Product Image & Floating 3D Badges */}
          <Link href={`/market/${encodeURIComponent(product.sku)}`} className="block relative h-52 bg-navy-950 overflow-hidden">
            <img
              src={imageUrl}
              alt={displayTitle}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/20 to-transparent" />

            <div
              className={`absolute top-3 ${
                isRTL ? 'right-3' : 'left-3'
              } bg-navy-950/85 backdrop-blur-md text-gold-400 border border-gold-500/40 px-2.5 py-1 rounded-xl text-[10px] font-black flex items-center gap-1 shadow-md`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{badgeText}</span>
            </div>

            <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-200 bg-navy-900/80 backdrop-blur px-2.5 py-1 rounded-lg border border-navy-700 flex items-center gap-1 ltr-num">
                <MapPin className="w-3 h-3 text-gold-400" />
                {displayCity}
              </span>

              {localStock > 0 ? (
                <span className="text-[10px] font-black bg-emerald-500 text-navy-950 px-2.5 py-1 rounded-lg shadow flex items-center gap-1">
                  <Zap className="w-3 h-3" />
                  <span>
                    {tx(
                      `متوفر بمخزن ${countryName} (${localStock})`,
                      `In ${countryName} Stock (${localStock})`,
                      `${countryName}现货 (${localStock})`
                    )}
                  </span>
                </span>
              ) : (
                <span className="text-[10px] font-bold bg-amber-500 text-navy-950 px-2.5 py-1 rounded-lg shadow flex items-center gap-1">
                  <Ship className="w-3 h-3" />
                  <span>
                    {tx(
                      `استيراد مباشر (${product.factoryLeadDays} أيام)`,
                      `Factory Direct (${product.factoryLeadDays}d lead)`,
                      `工厂直发 (${product.factoryLeadDays}天)`
                    )}
                  </span>
                </span>
              )}
            </div>
          </Link>

          {/* Product Details */}
          <div className="p-5 space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold text-gold-300/90 ltr-num">{product.sku}</span>
                {product.supplier?.code && (
                  <Link
                    href={`/market/supplier/${encodeURIComponent(product.supplier.code)}`}
                    className="text-[10px] font-bold text-sky-300 hover:text-gold-300 transition truncate max-w-[160px]"
                  >
                    {lang === 'ar' ? product.supplier.nameAr : product.supplier.nameEn}
                  </Link>
                )}
              </div>
              <Link href={`/market/${encodeURIComponent(product.sku)}`}>
                <h3 className="text-sm sm:text-base font-black text-white hover:text-gold-300 transition leading-snug line-clamp-2 mt-0.5">
                  {displayTitle}
                </h3>
              </Link>
              <p className="text-[11px] text-slate-300 line-clamp-2 mt-1">{displayDesc}</p>
            </div>

            {/* Wholesale Tier Pricing Chips */}
            {tiers.length > 0 && (
              <div className="grid grid-cols-3 gap-1.5 bg-[#041028]/80 p-2 rounded-2xl border border-sky-400/20">
                {tiers.slice(0, 3).map((tier, idx) => {
                  const isCurrentTier = unitPriceUSD === tier.priceUSD;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setQty(tier.minQty)}
                      className={`p-1.5 rounded-xl text-center transition ${
                        isCurrentTier
                          ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 shadow-sm font-black'
                          : 'hover:bg-white/10 text-slate-200'
                      }`}
                    >
                      <span className="block text-[9px] opacity-85">
                        +{tier.minQty} {unitName}
                      </span>
                      <span className="block text-xs font-mono font-black ltr-num">${tier.priceUSD}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Fulfillment Mode Selector */}
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
              <button
                type="button"
                disabled={localStock === 0}
                onClick={() => setFulfillmentMode('LOCAL_STOCK')}
                className={`py-2 px-2 rounded-xl border flex items-center justify-center gap-1 transition ${
                  fulfillmentMode === 'LOCAL_STOCK'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-black'
                    : localStock === 0
                    ? 'bg-navy-950/50 border-white/10 text-slate-500 cursor-not-allowed'
                    : 'bg-[#041028]/70 border-sky-400/20 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{tx('تسليم محلي سريع', 'Fast Local Stock', '本地仓极速发')}</span>
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentMode('CHINA_IMPORT')}
                className={`py-2 px-2 rounded-xl border flex items-center justify-center gap-1 transition ${
                  fulfillmentMode === 'CHINA_IMPORT'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-black'
                    : 'bg-[#041028]/70 border-sky-400/20 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Ship className="w-3.5 h-3.5" />
                <span>{tx('توريد مصنع الصين', 'China Factory Import', '中国工厂直采')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Landed Cost Footer & Add to Order Cart */}
        <div className="px-5 pb-5 pt-3 border-t border-sky-400/20 space-y-3 bg-[#030C20]/70">
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="text-[10px] text-slate-300 font-bold block">
                {fulfillmentMode === 'CHINA_IMPORT'
                  ? tx(
                      `التكلفة الواصلة تقديرياً لـ ${countryName}:`,
                      `Est. Landed Cost to ${countryName}:`,
                      `预计到岸价 (${countryName}):`
                    )
                  : tx(
                      `سعر التسليم المحلي في ${countryName}:`,
                      `Local Warehouse Price (${countryName}):`,
                      `本地仓交货价 (${countryName}):`
                    )}
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-gold-300 ltr-num">
                  {landedUnitLocal.toLocaleString()} {currencyInfo.currency}
                </span>
                <span className="text-[11px] font-mono text-sky-300/80 ltr-num">(${landedUnitUSD})</span>
              </div>
            </div>

            <div className={`${isRTL ? 'text-left' : 'text-right'} text-[10px] text-slate-300 space-y-0.5 shrink-0`}>
              <div className="flex items-center gap-1 justify-end font-mono font-bold text-sky-200 ltr-num">
                <Boxes className="w-3 h-3 text-gold-400 shrink-0" />
                <span>{(product.unitVolumeCBM * qty).toFixed(2)} CBM</span>
              </div>
              <div className="block">
                {tx('أقل كمية:', 'MOQ:', '起订量:')}{' '}
                <strong className="font-mono text-white ltr-num">{product.moq}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              dir="ltr"
              className="flex items-center border border-sky-400/30 bg-[#041028] rounded-xl overflow-hidden w-24 shrink-0"
            >
              <button
                type="button"
                onClick={() => setQty(Math.max(product.moq || 1, qty - 5))}
                className="px-2.5 py-2 text-gold-300 font-black hover:bg-white/10"
              >
                -
              </button>
              <input
                type="number"
                min={product.moq || 1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-transparent text-center text-xs font-black text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setQty(qty + 5)}
                className="px-2.5 py-2 text-gold-300 font-black hover:bg-white/10"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() => onAddToCart(product, qty, fulfillmentMode)}
              className="flex-1 py-2.5 px-3 bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 font-black text-xs rounded-xl shadow-gold-glow transition-all active:scale-95 flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{tx('أضف لسلة التوريد', 'Add to Supply Cart', '加入采购车')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
