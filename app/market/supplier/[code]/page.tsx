'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  ArrowLeft,
  BadgeCheck,
  Copy,
  Factory,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { useToast } from '@/components/ui/ToastProvider';
import CountryFlag from '@/components/ui/CountryFlag';
import ProductCard3D from '@/components/three/ProductCard3D';

const COUNTRY_META = {
  EG: { nameAr: 'مصر', nameEn: 'Egypt', currency: 'EGP', rate: 50.25, cbmSea: 145 },
  SA: { nameAr: 'السعودية', nameEn: 'Saudi Arabia', currency: 'SAR', rate: 3.75, cbmSea: 130 },
  AE: { nameAr: 'الإمارات', nameEn: 'UAE', currency: 'AED', rate: 3.67, cbmSea: 115 },
} as const;

export default function SupplierProfilePage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const { tx, lang, isRTL } = useTranslation();
  const { toast } = useToast();
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const [supplier, setSupplier] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [country, setCountry] = useState<'EG' | 'SA' | 'AE'>('EG');

  useEffect(() => {
    const code = params?.code;
    if (!code) return;
    setLoading(true);
    fetch(`/api/suppliers/${encodeURIComponent(code)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.supplier) {
          setSupplier(data.supplier);
        }
      })
      .finally(() => setLoading(false));
  }, [params?.code]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 rounded-3xl rim-lit-card animate-pulse" />
      </div>
    );
  }

  if (!supplier) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="rim-lit-card rounded-3xl p-8 text-white space-y-4">
          <Factory className="w-12 h-12 text-gold-400 mx-auto" />
          <h1 className="text-xl font-black">{tx('المصنع غير موجود', 'Supplier Not Found')}</h1>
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
  const products = Array.isArray(supplier.products) ? supplier.products : [];

  const handleCopyWeChat = () => {
    if (!supplier.wechatId) return;
    navigator.clipboard.writeText(supplier.wechatId);
    toast(tx('تم نسخ WeChat ID', 'WeChat ID copied'), supplier.wechatId, 'gold');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 pb-28 sm:pb-16 text-white">
      <div className="flex items-center gap-2 text-xs text-slate-300">
        <Link href="/market" className="hover:text-gold-300 transition flex items-center gap-1 font-bold">
          <BackArrow className="w-4 h-4" />
          <span>{tx('متجر المصانع', 'Marketplace')}</span>
        </Link>
        <span className="text-slate-500">/</span>
        <span className="text-gold-300 font-mono ltr-num">{supplier.code}</span>
      </div>

      {/* Supplier Hero Banner */}
      <div className="rim-lit-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-gold-400 shrink-0 shadow-lg">
              <Factory className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black inline-flex items-center gap-1">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span>{supplier.contractBadge}</span>
                </span>
                <span className="text-[10px] font-mono text-sky-300 ltr-num">{supplier.code}</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-black text-white">
                {lang === 'ar' ? supplier.nameAr : supplier.nameEn}
              </h1>
              {supplier.nameZh && (
                <p className="text-xs text-slate-400 font-medium">{supplier.nameZh}</p>
              )}
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <CountryFlag code="CN" className="w-4 h-3" />
                  <MapPin className="w-3.5 h-3.5 text-gold-400" />
                  <span>
                    {supplier.city} • {supplier.province}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-gold-300 font-bold ltr-num">
                  <Star className="w-3.5 h-3.5 fill-gold-400 text-gold-400" />
                  {supplier.rating} / 5
                </span>
                <span className="inline-flex items-center gap-1 text-sky-200 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {tx(`${supplier.yearsVerified} سنوات تعاقد معتمد`, `${supplier.yearsVerified} yrs verified`)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {supplier.wechatId && (
              <button
                type="button"
                onClick={handleCopyWeChat}
                className="px-4 py-2.5 rounded-xl rim-lit-capsule text-sky-100 hover:text-gold-300 text-xs font-bold flex items-center gap-2"
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="font-mono ltr-num">WeChat: {supplier.wechatId}</span>
              </button>
            )}
            <a
              href={`https://wa.me/201000000001?text=${encodeURIComponent(
                `مرحباً VISION SHIPPING، أرغب في طلب تسعير مباشر من المصنع: ${supplier.nameAr} (${supplier.code})`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs flex items-center gap-2 shadow-gold-glow"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{tx('تواصل مباشر للتوريد', 'Direct Factory RFQ')}</span>
            </a>
          </div>
        </div>

        <div className="border-t border-sky-400/20 pt-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="md:col-span-2 space-y-1">
            <span className="text-[11px] font-black text-gold-300 block">
              {tx('نبذة عن المصنع والتخصص', 'Factory Profile & Specialty')}
            </span>
            <p className="text-slate-300 leading-relaxed">
              {supplier.descriptionAr || supplier.specialtyAr}
            </p>
          </div>
          <div className="bg-[#041028]/80 rounded-2xl p-4 border border-sky-400/20 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 block">
                {tx('عدد المنتجات المعتمدة', 'Active Products')}
              </span>
              <strong className="text-2xl font-black text-gold-300 font-mono ltr-num">
                {products.length}
              </strong>
            </div>
            <div className="text-end">
              <span className="text-[10px] text-slate-400 block">
                {tx('أسواق التوريد', 'Export Markets')}
              </span>
              <div className="flex items-center gap-1.5 mt-1 justify-end">
                <CountryFlag code="EG" className="w-4 h-3" />
                <CountryFlag code="SA" className="w-4 h-3" />
                <CountryFlag code="AE" className="w-4 h-3" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Supplier Catalog Header & Currency Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg sm:text-2xl font-black text-white">
          {tx(`منتجات المصنع (${products.length})`, `Factory Catalog (${products.length})`)}
        </h2>
        <div className="flex items-center gap-1.5">
          {(['EG', 'SA', 'AE'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCountry(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition ${
                country === c
                  ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black'
                  : 'rim-lit-capsule text-slate-200'
              }`}
            >
              <CountryFlag code={c} className="w-4 h-3" />
              <span>{COUNTRY_META[c].currency}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((prod: any) => (
          <ProductCard3D
            key={prod.id}
            product={prod}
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
    </div>
  );
}
