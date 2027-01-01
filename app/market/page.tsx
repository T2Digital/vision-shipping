'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ShoppingBag,
  ShieldCheck,
  Search,
  Truck,
  Zap,
  X,
  Trash2,
  CheckCircle2,
  CreditCard,
  Building2,
  Upload,
  Star,
  MapPin,
  Boxes,
  Sparkles,
} from 'lucide-react';
import ProductCard3D from '@/components/three/ProductCard3D';
import { useToast } from '@/components/ui/ToastProvider';
import { useTranslation } from '@/lib/i18n';
import { localizeLogisticsText } from '@/lib/three-cleanup';
import CountryFlag from '@/components/ui/CountryFlag';

const ContainerLoader3D = dynamic(() => import('@/components/three/ContainerLoader3D'), {
  ssr: false,
});

const MaritimeNetworkBg3D = dynamic(() => import('@/components/three/MaritimeNetworkBg3D'), {
  ssr: false,
});

interface CartItem {
  product: any;
  quantity: number;
  fulfillmentMode: 'LOCAL_STOCK' | 'CHINA_IMPORT';
}

export default function RegionalMarketplacePage() {
  const { toast } = useToast();
  const { tx, lang, isRTL } = useTranslation();

  const COUNTRIES = {
    EG: {
      code: 'EG' as const,
      flag: '🇪🇬',
      name: tx('مصر', 'Egypt', '埃及'),
      currency: 'EGP',
      defaultRate: 50.25,
      cbmSeaUSD: 145,
      cities:
        lang === 'ar'
          ? ['القاهرة الكبرى', 'الإسكندرية', 'العاشر من رمضان', '6 أكتوبر', 'المنصورة', 'طنطا']
          : ['Greater Cairo', 'Alexandria', '10th of Ramadan', '6th of October', 'Mansoura', 'Tanta'],
    },
    SA: {
      code: 'SA' as const,
      flag: '🇸🇦',
      name: tx('السعودية', 'Saudi Arabia', '沙特'),
      currency: 'SAR',
      defaultRate: 3.75,
      cbmSeaUSD: 130,
      cities:
        lang === 'ar'
          ? ['الرياض', 'جدة', 'الدمام', 'الخبر', 'مكة المكرمة', 'القصيم']
          : ['Riyadh', 'Jeddah', 'Dammam', 'Khobar', 'Makkah', 'Qassim'],
    },
    AE: {
      code: 'AE' as const,
      flag: '🇦🇪',
      name: tx('الإمارات', 'UAE', '阿联酋'),
      currency: 'AED',
      defaultRate: 3.67,
      cbmSeaUSD: 115,
      cities:
        lang === 'ar'
          ? ['دبي', 'أبوظبي', 'الشارقة', 'عجمان', 'جبل علي']
          : ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Jebel Ali'],
    },
  };

  const CATEGORIES = [
    { id: 'ALL', label: tx('جميع القطاعات', 'All Categories', '全部品类') },
    { id: 'SOLAR_ENERGY', label: tx('طاقة شمسية وليثيوم ☀️', 'Solar & Lithium ☀️', '光伏与锂电 ☀️') },
    { id: 'HOME_KITCHEN', label: tx('تجهيزات كافيهات ومطاعم ☕', 'Commercial Kitchen & Cafe ☕', '餐饮咖啡设备 ☕') },
    { id: 'SMART_GADGETS', label: tx('أنظمة ذكية وأقفال 3D 🔐', 'Smart Locks & IoT 🔐', '3D智能门锁 🔐') },
    { id: 'INDUSTRIAL', label: tx('معدات وماكينات صناعية ⚙️', 'Industrial Machinery ⚙️', '工业机械设备 ⚙️') },
  ];

  const [country, setCountry] = useState<'EG' | 'SA' | 'AE'>('EG');
  const [category, setCategory] = useState('ALL');
  const [stockOnly, setStockOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  // Cart & Checkout Drawer
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [selectedCity, setSelectedCity] = useState('القاهرة الكبرى');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [selectedCourierId, setSelectedCourierId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'BANK_TRANSFER' | 'PAYMOB' | 'COD'>('BANK_TRANSFER');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<any>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('vision_user');
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        setClientName(u.name || '');
        setClientPhone(u.phone || u.whatsapp || '');
        setClientEmail(u.email || '');
        if (u.countryCode && ['EG', 'SA', 'AE'].includes(u.countryCode)) {
          setCountry(u.countryCode);
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    setSelectedCity(COUNTRIES[country].cities[0]);
  }, [country, lang]);

  // Escape Key listener to dismiss slide-over cart drawer cleanly
  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartOpen]);

  useEffect(() => {
    const fetchMarketData = async () => {
      setLoading(true);
      try {
        const [supRes, prodRes, setRes, courRes] = await Promise.all([
          fetch('/api/suppliers'),
          fetch(`/api/products?country=${country}&category=${category}&stockOnly=${stockOnly}`),
          fetch('/api/settings'),
          fetch(`/api/couriers?country=${country}`),
        ]);
        const supData = await supRes.json();
        const prodData = await prodRes.json();
        const setData = await setRes.json();
        const courData = await courRes.json();

        if (supData.success) setSuppliers(supData.suppliers || []);
        if (prodData.success) setProducts(prodData.products || []);
        if (setData.success) setSettings(setData.settings || {});
        if (courData.success) {
          const list = courData.couriers || [];
          setCouriers(list);
          if (list[0]) setSelectedCourierId(list[0].id);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchMarketData();
  }, [country, category, stockOnly]);

  const activeMeta = COUNTRIES[country];
  const liveRate =
    country === 'SA'
      ? parseFloat(settings.rate_usd_to_sar || '3.75')
      : country === 'AE'
      ? parseFloat(settings.rate_usd_to_aed || '3.67')
      : parseFloat(settings.rate_usd_to_egp || '50.25');
  const liveCbmSeaUSD =
    country === 'SA'
      ? parseFloat(settings.sea_freight_rate_cbm_sa || '130')
      : country === 'AE'
      ? parseFloat(settings.sea_freight_rate_cbm_ae || '115')
      : parseFloat(settings.sea_freight_rate_cbm_eg || '145');

  const paymobEnabled = settings.paymob_enabled === 'true';

  const handleAddToCart = (
    product: any,
    qty: number,
    mode: 'LOCAL_STOCK' | 'CHINA_IMPORT'
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.fulfillmentMode === mode
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx].quantity += qty;
        return updated;
      }
      return [...prev, { product, quantity: qty, fulfillmentMode: mode }];
    });
    const prodTitle = lang === 'ar' ? product.titleAr : product.titleEn || product.titleAr;
    toast(
      tx('تمت الإضافة لسلة التوريد الموحدة', 'Added to Unified Supply Cart', '已加入采购车'),
      `${prodTitle} (${qty})`,
      'gold'
    );
    setCartOpen(true);
  };

  // Auto-add SKU passed from /market/[sku]?add=<SKU>&qty=<qty> and open Cart Drawer!
  useEffect(() => {
    if (products.length === 0 || typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const addSku = sp.get('add');
    if (!addSku) return;
    const qtyParam = Math.max(1, parseInt(sp.get('qty') || '1', 10) || 1);
    const match = products.find((p) => p.sku === addSku);
    if (match) {
      const localStock =
        country === 'EG' ? match.stockEgypt : country === 'SA' ? match.stockSaudi : match.stockUAE;
      handleAddToCart(match, qtyParam, localStock > 0 ? 'LOCAL_STOCK' : 'CHINA_IMPORT');
      // Clean URL so refresh does not duplicate the add
      window.history.replaceState({}, '', '/market');
    }
  }, [products]);

  const filteredProducts = products.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.titleAr?.toLowerCase().includes(q) ||
      p.titleEn?.toLowerCase().includes(q) ||
      p.sku?.toLowerCase().includes(q)
    );
  });

  const cartHasChinaImport = cart.some((i) => i.fulfillmentMode === 'CHINA_IMPORT');
  const cartMode: 'LOCAL_STOCK' | 'CHINA_IMPORT' = cartHasChinaImport ? 'CHINA_IMPORT' : 'LOCAL_STOCK';

  let cartSubtotalUSD = 0;
  let cartTotalCBM = 0;
  let cartTotalKg = 0;
  let cartPackages = 0;

  cart.forEach((item) => {
    const tiers = Array.isArray(item.product.tiers) ? item.product.tiers : [];
    let unitUSD = item.product.basePriceUSD;
    if (tiers.length > 0) {
      const match = [...tiers].sort((a, b) => b.minQty - a.minQty).find((t) => item.quantity >= t.minQty);
      if (match) unitUSD = match.priceUSD;
    }
    cartSubtotalUSD += unitUSD * item.quantity;
    cartTotalCBM += item.product.unitVolumeCBM * item.quantity;
    cartTotalKg += item.product.unitWeightKg * item.quantity;
    cartPackages += item.quantity;
  });

  const cartSeaFreightUSD =
    cartMode === 'CHINA_IMPORT' && cart.length > 0
      ? Math.max(45, Math.round(Math.max(0.3, cartTotalCBM) * liveCbmSeaUSD))
      : 0;
  const cartCustomsEstUSD = cartMode === 'CHINA_IMPORT' ? Math.round(cartSubtotalUSD * 0.08) : 0;

  const chosenCourier = couriers.find((c) => c.id === selectedCourierId) || couriers[0];
  const cartDomesticUSD = chosenCourier
    ? Math.round(
        chosenCourier.baseFeeUSD +
          Math.max(cartTotalKg * chosenCourier.ratePerKgUSD, cartTotalCBM * chosenCourier.ratePerCbmUSD)
      )
    : 15;

  const grandTotalUSD = Math.round(cartSubtotalUSD + cartSeaFreightUSD + cartCustomsEstUSD + cartDomesticUSD);
  const grandTotalLocal = Math.round(grandTotalUSD * liveRate);

  const handleReceiptUpload = async (file: File) => {
    setUploadingReceipt(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.success) {
        setReceiptUrl(data.fileUrl);
        toast(tx('تم إرفاق إيصال السداد بنجاح', 'Payment receipt uploaded'), data.fileName, 'success');
      } else {
        toast(tx('تعذر رفع الإيصال', 'Upload failed'), data.error, 'error');
      }
    } catch {
      toast(tx('خطأ في الاتصال أثناء رفع الملف', 'Connection error'), '', 'error');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmittingOrder(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
          clientName,
          clientPhone,
          clientEmail,
          countryCode: country,
          city: selectedCity,
          deliveryAddress,
          fulfillmentMode: cartMode,
          domesticCourierId: selectedCourierId || undefined,
          paymentMethod,
          receiptFileUrl: receiptUrl || undefined,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        toast(tx('تعذر إتمام الطلب', 'Order failed'), data.error, 'error');
        return;
      }

      if (paymentMethod === 'PAYMOB' && data.paymentUrl) {
        toast(tx('جاري تحويلك لبوابة الدفع الآمن Paymob...', 'Redirecting to Paymob Secure Checkout...'), '', 'gold');
        window.location.href = data.paymentUrl;
        return;
      }

      setCompletedOrder({
        orderNumber: data.order.orderNumber,
        trackingNumber: data.trackingNumber,
        totalLocal: data.order.totalLocalAmount,
        currency: data.order.currencyCode,
      });
      setCart([]);
      setCartOpen(false);
      toast(
        tx('تم تسجيل طلب التوريد بنجاح!', 'Supply Order Confirmed!'),
        `#${data.order.orderNumber}`,
        'success'
      );
    } catch (err: any) {
      toast(tx('حدث خطأ في الاتصال', 'Network error'), err.message, 'error');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const activePaymentButtonsCount = 1 + (paymobEnabled ? 1 : 0) + (cartMode === 'LOCAL_STOCK' ? 1 : 0);

  return (
    <div className="space-y-8 pb-28 sm:pb-14">
      {/* ========================================================================= */}
      {/* 🛍️ Marketplace Luxury 3D Header & Regional Country Selector */}
      {/* ========================================================================= */}
      <section className="relative overflow-hidden aurora-hero-bg text-white pt-8 pb-12 px-4 sm:px-6 lg:px-8 border-b border-navy-800">
        <MaritimeNetworkBg3D variant="emerald" />

        <div className="max-w-7xl mx-auto relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-4 text-center lg:text-start max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 px-3.5 py-1.5 rounded-full text-xs font-black">
              <Sparkles className="w-3.5 h-3.5 text-gold-400" />
              <span>
                {tx(
                  'VISION MARKET • معرض منتجات الموردين والمصانع المتعاقدة',
                  'VISION MARKET • Verified Contracted Factory Marketplace',
                  'VISION MARKET • 签约认证工厂直采商城'
                )}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
              {tx('استورد وتسوّق مباشرة من', 'Source & Import Directly from', '直接采购与进口')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-gold-400 via-amber-300 to-emerald-400">
                {tx('مصانعنا المعتمدة بالصين', 'Our Audited China Factories', '中国认证合作工厂')}
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {tx(
                'منتجات مفحوصة بعقود توريد رسمية مع VISION، متوفرة بمخزون فوري في مصر والسعودية والإمارات أو بالاستيراد المباشر من المصنع شاملاً الشحن البحري والتخليص والتوصيل الداخلي لبابك!',
                'Audited products under direct VISION supply contracts—available from ready regional stock across Egypt, Saudi Arabia & UAE or factory-direct import with sea freight & doorstep delivery!'
              )}
            </p>

            {/* Regional Market & Currency Switcher */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-2">
              <span className="text-xs text-slate-400 font-bold">
                {tx('اختر دولة التوريد والتسليم:', 'Destination & Currency:', '选择目的国与币种:')}
              </span>
              {(['EG', 'SA', 'AE'] as const).map((c) => {
                const info = COUNTRIES[c];
                const active = country === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCountry(c)}
                    className={`px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-2 ${
                      active
                        ? 'bg-gradient-to-r from-gold-500 to-amber-400 text-navy-950 shadow-lg shadow-gold-500/30 scale-105'
                        : 'bg-navy-900/90 border border-navy-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <CountryFlag code={c} className="w-4 h-3" />
                    <span>{info.name}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ltr-num ${
                        active ? 'bg-navy-950 text-gold-400' : 'bg-navy-800 text-slate-400'
                      }`}
                    >
                      {info.currency}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verified Partner Factories Highlight Card */}
          <div className="w-full lg:w-96 bg-navy-900/80 backdrop-blur-xl rounded-3xl p-5 border border-gold-500/30 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-gold-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                {tx(`المصانع الصينية المتعاقدة (${suppliers.length})`, `Partner Factories (${suppliers.length})`)}
              </span>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 text-xs font-black flex items-center gap-1.5 shadow transition"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{tx(`سلة التوريد (${cart.length})`, `Supply Cart (${cart.length})`)}</span>
              </button>
            </div>

            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {suppliers.map((sup) => (
                <Link
                  key={sup.id}
                  href={`/market/supplier/${encodeURIComponent(sup.code)}`}
                  className="p-2.5 rounded-2xl bg-navy-950/80 border border-navy-800 hover:border-gold-400/60 flex items-center justify-between gap-2 text-xs transition block"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white line-clamp-1">
                      {lang === 'ar' ? sup.nameAr : sup.nameEn || sup.nameAr}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span className="flex items-center gap-0.5 text-gold-400 ltr-num">
                        <MapPin className="w-3 h-3" /> {localizeLogisticsText(sup.city, lang)}
                      </span>
                      <span>
                        • {tx(`خبرة ${sup.yearsVerified} سنوات`, `${sup.yearsVerified} yrs verified`)}
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono font-bold text-[10px] flex items-center gap-0.5 shrink-0 ltr-num">
                    <Star className="w-3 h-3 fill-gold-400 text-gold-400" /> {sup.rating}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 🔍 Filters, Search & Local Fast-Stock Switch */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white rounded-3xl p-4 shadow-md border border-slate-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto md:flex-wrap no-scrollbar pb-1 lg:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  category === cat.id
                    ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 shadow font-black'
                    : 'bg-[#041028]/80 border border-sky-400/20 text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStockOnly(!stockOnly)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 whitespace-nowrap ${
                stockOnly
                  ? 'bg-emerald-500 border-emerald-600 text-navy-950 font-black shadow'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{tx(`مخزون فوري في ${activeMeta.name}`, `In ${activeMeta.name} Stock`)}</span>
            </button>

            <div className="relative flex-1 md:w-60">
              <Search
                className={`w-4 h-4 text-slate-400 absolute ${
                  isRTL ? 'right-3' : 'left-3'
                } top-1/2 -translate-y-1/2`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tx('ابحث عن منتج أو كود SKU...', 'Search product or SKU...')}
                className={`w-full ${
                  isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'
                } py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold outline-none focus:border-gold-500`}
              />
            </div>
          </div>
        </div>

        {/* Completed Order Banner */}
        {completedOrder && (
          <div className="bg-gradient-to-r from-emerald-950 to-navy-950 text-white p-6 rounded-3xl border-2 border-emerald-400/50 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-emerald-400 font-black text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>
                  {tx(
                    `تم اعتماد طلب التوريد رقم ${completedOrder.orderNumber} بنجاح!`,
                    `Supply Order ${completedOrder.orderNumber} Confirmed!`
                  )}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {tx('القيمة الإجمالية:', 'Total Amount:')}{' '}
                <strong className="ltr-num">
                  {completedOrder.totalLocal?.toLocaleString()} {completedOrder.currency}
                </strong>
                {completedOrder.trackingNumber && (
                  <>
                    {' '}
                    • {tx('رقم الشحنة البحرية المرتبطة:', 'Linked Sea Shipment:')}{' '}
                    <strong className="text-gold-400 font-mono ltr-num">{completedOrder.trackingNumber}</strong>
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {completedOrder.trackingNumber && (
                <Link
                  href={`/track?number=${completedOrder.trackingNumber}`}
                  className="px-4 py-2.5 rounded-xl bg-gold-500 text-navy-950 font-black text-xs shadow"
                >
                  {tx('تتبع الشحنة الآن', 'Track Shipment Now')}
                </Link>
              )}
              <Link
                href="/portal"
                className="px-4 py-2.5 rounded-xl bg-navy-800 text-white font-bold text-xs border border-navy-700"
              >
                {tx('بوابة طلباتي', 'My Portal')}
              </Link>
            </div>
          </div>
        )}

        {/* 3D Interactive Products Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-[440px] rounded-3xl skeleton-shimmer border border-slate-200" />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((prod) => (
              <ProductCard3D
                key={prod.id}
                product={prod}
                countryCode={country}
                currencyInfo={{
                  currency: activeMeta.currency,
                  rate: liveRate,
                  cbmSeaRateUSD: liveCbmSeaUSD,
                }}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-2">
            <Boxes className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-black text-base text-navy-950">
              {tx('لا توجد منتجات مطابقة لهذا الفلتر', 'No matching products found')}
            </h3>
            <p className="text-xs text-slate-500">
              {tx(
                'جرّب إيقاف فلتر المخزون المحلي لاستعراض كافة منتجات الاستيراد المباشر من المصانع.',
                'Try disabling the local-stock filter to view all factory-direct import products.'
              )}
            </p>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* 🛒 Floating Cart Trigger & Slide-Over 3D Import Checkout Drawer (z-[90]) */}
      {/* ========================================================================= */}
      {cart.length > 0 && !cartOpen && (
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="fixed bottom-20 lg:bottom-6 end-4 z-40 py-3 px-4 rounded-2xl bg-navy-950/95 hover:bg-navy-900 text-gold-400 font-black text-xs shadow-2xl border-2 border-gold-400 flex items-center gap-2.5 backdrop-blur-md transition-transform hover:scale-105"
        >
          <ShoppingBag className="w-4 h-4 text-gold-400" />
          <span>
            {tx(`سلة التوريد (${cart.length})`, `Supply Cart (${cart.length})`)} •{' '}
            <span className="ltr-num text-white">
              {grandTotalLocal.toLocaleString()} {activeMeta.currency}
            </span>
          </span>
        </button>
      )}

      {cartOpen && (
        <div
          className="fixed inset-0 !mt-0 z-[90] bg-navy-950/75 backdrop-blur-sm flex justify-end"
          onClick={() => setCartOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-50 w-full max-w-xl h-full overflow-y-auto p-5 sm:p-6 shadow-2xl flex flex-col justify-between space-y-6"
          >
            <div className="space-y-5">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-navy-950 text-gold-400 flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-navy-950 flex items-center gap-2">
                      <span>
                        {tx('سلة التوريد والشحن إلى', 'Supply & Freight Checkout:')}
                      </span>
                      <CountryFlag code={country} className="w-5 h-3.5" />
                      <span>{activeMeta.name}</span>
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {tx(
                        'شاملة التوصيل الداخلي عبر شركائنا لباب مخزنك أو متجرك',
                        'Includes domestic doorstep courier delivery to your warehouse'
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  aria-label="Close"
                  className="p-2 rounded-xl bg-white border text-slate-500 hover:text-navy-950"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs font-bold">
                  {tx(
                    'السلة فارغة حالياً — أضف منتجات من معرض المصانع المعتمدة',
                    'Your supply cart is empty — add items from the verified factory catalog'
                  )}
                </div>
              ) : (
                <>
                  {/* Cart Items */}
                  <div className="space-y-2.5">
                    {cart.map((item, idx) => (
                      <div
                        key={`${item.product.id}_${item.fulfillmentMode}`}
                        className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-black text-navy-950 truncate">
                            {lang === 'ar' ? item.product.titleAr : item.product.titleEn || item.product.titleAr}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {tx('الكمية:', 'Qty:')} <strong className="ltr-num">{item.quantity}</strong> •{' '}
                            <span
                              className={
                                item.fulfillmentMode === 'LOCAL_STOCK'
                                  ? 'text-emerald-600 font-bold'
                                  : 'text-blue-600 font-bold'
                              }
                            >
                              {item.fulfillmentMode === 'LOCAL_STOCK'
                                ? tx('مخزون محلي سريع', 'Fast Local Stock')
                                : tx('توريد مصنع الصين', 'China Factory Import')}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-xl"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Live 3D Container Fill Preview inside Cart */}
                  {cartMode === 'CHINA_IMPORT' && (
                    <ContainerLoader3D
                      totalCBM={Math.round(cartTotalCBM * 100) / 100}
                      cartonCount={cartPackages}
                      weightKg={Math.round(cartTotalKg)}
                    />
                  )}

                  {/* Checkout Form */}
                  <form onSubmit={handlePlaceOrder} className="bg-white p-5 rounded-3xl border border-slate-200 space-y-4">
                    <h3 className="text-sm font-black text-navy-950 flex items-center gap-2">
                      <Truck className="w-4 h-4 text-gold-500" />
                      {tx(
                        `بيانات التوصيل الداخلي لباب العميل (${activeMeta.name})`,
                        `Doorstep Delivery Details (${activeMeta.name})`
                      )}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        placeholder={tx('اسم المستلم أو الشركة *', 'Recipient or Company Name *')}
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold outline-none focus:border-gold-500"
                      />
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        placeholder={tx('رقم الجوال / واتساب *', 'Mobile / WhatsApp *')}
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold outline-none focus:border-gold-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">
                          {tx('المدينة / المنطقة', 'City / Region')}
                        </label>
                        <select
                          value={selectedCity}
                          onChange={(e) => setSelectedCity(e.target.value)}
                          className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold outline-none focus:border-gold-500"
                        >
                          {activeMeta.cities.map((ct) => (
                            <option key={ct} value={ct}>
                              {ct}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">
                          {tx('شركة الشحن الداخلي المعتمدة', 'Domestic Courier Partner')}
                        </label>
                        <select
                          value={selectedCourierId}
                          onChange={(e) => setSelectedCourierId(e.target.value)}
                          className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold outline-none focus:border-gold-500"
                        >
                          {couriers.map((cr) => (
                            <option key={cr.id} value={cr.id}>
                              {lang === 'ar' ? cr.nameAr : cr.nameEn || cr.nameAr} ({localizeLogisticsText(cr.estimatedDays, lang, 'sla')})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <input
                      type="text"
                      required
                      placeholder={tx('العنوان التفصيلي للمخزن أو المتجر *', 'Full Warehouse or Store Street Address *')}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold outline-none focus:border-gold-500"
                    />

                    {/* Payment Method Selection */}
                    <div className="space-y-2 pt-2 border-t">
                      <span className="text-xs font-black text-navy-950 block">
                        {tx('وسيلة السداد المعتمدة:', 'Payment Method:')}
                      </span>
                      <div
                        className={`grid grid-cols-1 ${
                          activePaymentButtonsCount === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                        } gap-2`}
                      >
                        {paymobEnabled && (
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('PAYMOB')}
                            className={`p-3 rounded-2xl border text-start transition flex items-center gap-2 ${
                              paymentMethod === 'PAYMOB'
                                ? 'bg-navy-950 text-gold-400 border-gold-500 shadow-md'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            <CreditCard className="w-4 h-4 shrink-0 text-gold-400" />
                            <div>
                              <span className="text-xs font-black block">{tx('دفع Paymob', 'Paymob Online')}</span>
                              <span className="text-[10px] opacity-80">{tx('بطاقات • محافظ', 'Cards • Wallets')}</span>
                            </div>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('BANK_TRANSFER')}
                          className={`p-3 rounded-2xl border text-start transition flex items-center gap-2 ${
                            paymentMethod === 'BANK_TRANSFER'
                              ? 'bg-navy-950 text-gold-400 border-gold-500 shadow-md'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          <Building2 className="w-4 h-4 shrink-0 text-gold-400" />
                          <div>
                            <span className="text-xs font-black block">
                              {tx('تحويل بنكي / إنستاباي', 'Bank / InstaPay')}
                            </span>
                            <span className="text-[10px] opacity-80">{tx('إرفاق إيصال', 'Receipt upload')}</span>
                          </div>
                        </button>

                        {cartMode === 'LOCAL_STOCK' && (
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('COD')}
                            className={`p-3 rounded-2xl border text-start transition flex items-center gap-2 ${
                              paymentMethod === 'COD'
                                ? 'bg-navy-950 text-gold-400 border-gold-500 shadow-md'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            <Truck className="w-4 h-4 shrink-0 text-emerald-400" />
                            <div>
                              <span className="text-xs font-black block">{tx('عند الاستلام', 'Cash on Delivery')}</span>
                              <span className="text-[10px] opacity-80">{tx('مخزون محلي', 'Local stock')}</span>
                            </div>
                          </button>
                        )}
                      </div>

                      {paymentMethod === 'BANK_TRANSFER' && (
                        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-navy-950 space-y-2">
                          <p className="font-bold">
                            {lang === 'ar'
                              ? settings.bank_details_ar
                              : settings.bank_details_en ||
                                'CIB Commercial International Bank — VISION SHIPPING & TRADE — Corporate Account'}
                          </p>
                          <p className="font-mono text-xs text-amber-900 ltr-num">
                            InstaPay: {settings.instapay_address}
                          </p>
                          <label className="inline-flex items-center gap-2 cursor-pointer py-1.5 px-3 rounded-xl bg-navy-950 text-gold-400 font-bold text-xs">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingReceipt
                                ? tx('جاري الرفع...', 'Uploading...')
                                : receiptUrl
                                ? tx('تم إرفاق الإيصال ✅', 'Receipt Attached ✅')
                                : tx('إرفاق صورة الإيصال (اختياري الآن)', 'Attach Transfer Receipt (Optional)')}
                            </span>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              className="hidden"
                              onChange={(e) => e.target.files?.[0] && handleReceiptUpload(e.target.files[0])}
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Transparent Landed-Cost Breakdown */}
                    <div className="bg-navy-950 text-white p-4 rounded-2xl space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>{tx('قيمة البضاعة من المصنع:', 'Factory Goods Subtotal:')}</span>
                        <span className="font-mono ltr-num">${Math.round(cartSubtotalUSD).toLocaleString()}</span>
                      </div>
                      {cartMode === 'CHINA_IMPORT' && (
                        <>
                          <div className="flex justify-between text-slate-300">
                            <span>
                              {tx('الشحن البحري', 'Sea Freight')} (<span className="ltr-num">{cartTotalCBM.toFixed(2)} CBM</span>):
                            </span>
                            <span className="font-mono ltr-num">${cartSeaFreightUSD}</span>
                          </div>
                          <div className="flex justify-between text-slate-300">
                            <span>{tx('رسوم التخليص والمناولة الجمركية التقديرية:', 'Est. Customs & Port Handling:')}</span>
                            <span className="font-mono ltr-num">${cartCustomsEstUSD}</span>
                          </div>
                        </>
                      )}
                      <div className="flex justify-between text-slate-300">
                        <span>
                          {tx('التوصيل الداخلي لبابك', 'Domestic Doorstep Courier')} (
                          {lang === 'ar'
                            ? chosenCourier?.nameAr || 'شحن محلي'
                            : chosenCourier?.nameEn || chosenCourier?.nameAr || 'Courier'}
                          ):
                        </span>
                        <span className="font-mono ltr-num">${cartDomesticUSD}</span>
                      </div>
                      <div className="flex justify-between items-baseline pt-2 border-t border-navy-800 text-gold-400 font-black text-sm">
                        <span>{tx('الإجمالي الواصل لبابك:', 'Total Landed Cost:')}</span>
                        <span className="ltr-num">
                          {grandTotalLocal.toLocaleString()} {activeMeta.currency}{' '}
                          <span className="text-[11px] text-slate-400 font-mono">(${grandTotalUSD})</span>
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingOrder}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black text-sm shadow-xl transition flex items-center justify-center gap-2"
                    >
                      <span>
                        {submittingOrder
                          ? tx('جاري اعتماد الطلب...', 'Submitting order...')
                          : paymentMethod === 'PAYMOB'
                          ? tx('تأكيد والانتقال للدفع الآمن عبر Paymob', 'Confirm & Pay Securely via Paymob')
                          : tx('تأكيد طلب التوريد والشحن لبابك', 'Confirm Supply & Doorstep Delivery Order')}
                      </span>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
