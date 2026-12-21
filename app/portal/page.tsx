'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Ship,
  FileText,
  CheckCircle2,
  ShieldCheck,
  User,
  CreditCard,
  Printer,
  Upload,
  Check,
  LogOut,
  ShoppingBag,
  Copy,
  QrCode,
  Warehouse,
  ExternalLink,
} from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import { useTranslation } from '@/lib/i18n';
import VipShippingMarkCard3D from '@/components/three/VipShippingMarkCard3D';
import ThermalBarcodeLabelModal from '@/components/futuristic/ThermalBarcodeLabelModal';

export default function ClientPortalPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { tx, lang, isRTL } = useTranslation();

  const [activeTab, setActiveTab] = useState<
    'shipments' | 'orders' | 'quotes' | 'shipping_mark' | 'invoices' | 'profile'
  >('shipments');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileWhatsapp, setProfileWhatsapp] = useState('');
  const [profileCompany, setProfileCompany] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  const [selectedQuoteForPdf, setSelectedQuoteForPdf] = useState<any>(null);
  const [showCartonLabelModal, setShowCartonLabelModal] = useState(false);

  const [slipUploading, setSlipUploading] = useState<string | null>(null);
  const [paymobRedirecting, setPaymobRedirecting] = useState<string | null>(null);

  // Escape Key listener to dismiss printable modals cleanly
  useEffect(() => {
    if (!showCartonLabelModal && !selectedQuoteForPdf) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCartonLabelModal(false);
        setSelectedQuoteForPdf(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCartonLabelModal, selectedQuoteForPdf]);

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [resMe, resQuotes, resShipments, resOrders, resSettings] = await Promise.all([
        fetch('/api/auth', { cache: 'no-store' }),
        fetch('/api/quotes', { cache: 'no-store' }),
        fetch('/api/shipments', { cache: 'no-store' }),
        fetch('/api/orders', { cache: 'no-store' }),
        fetch('/api/settings', { cache: 'no-store' }),
      ]);

      const dataMe = await resMe.json();
      if (dataMe.success && dataMe.user) {
        setCurrentUser(dataMe.user);
        localStorage.setItem('vision_user', JSON.stringify(dataMe.user));
        if (!silent) {
          setProfileName(dataMe.user.name || '');
          setProfilePhone(dataMe.user.phone || '');
          setProfileWhatsapp(dataMe.user.whatsapp || '');
          setProfileCompany(dataMe.user.company || '');
        }
      }

      const [dataQ, dataS, dataO, dataSet] = await Promise.all([
        resQuotes.json(),
        resShipments.json(),
        resOrders.json(),
        resSettings.json(),
      ]);

      if (dataQ.success) setQuotes(dataQ.quotes || []);
      if (dataS.success) setShipments(dataS.shipments || []);
      if (dataO.success) setOrders(dataO.orders || []);
      if (dataSet.success) setSettings(dataSet.settings || {});
    } catch (e) {
      if (!silent) console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Live Auto-Refresh every 20s for Client Portal (pauses when tab is hidden)
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      loadData(true);
    }, 20000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('vision_user');
    if (!saved) {
      router.push('/login');
      return;
    }
    try {
      const u = JSON.parse(saved);
      setCurrentUser(u);
      setProfileName(u.name || '');
      setProfilePhone(u.phone || '');
      setProfileWhatsapp(u.whatsapp || '');
      setProfileCompany(u.company || '');
      loadData();
    } catch {
      router.push('/login');
    }
  }, [router]);

  const shippingMark = currentUser?.shippingMark || 'VS-EG-1001';
  const paymobEnabled = settings.paymob_enabled === 'true';

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast(
      tx(`تم نسخ ${label}`, `Copied ${label}`),
      tx('يمكنك لصقه الآن وإرساله للمورد الصيني عبر WeChat أو Alibaba', 'Ready to paste to your Chinese supplier via WeChat or Alibaba'),
      'gold'
    );
  };

  const handleQuoteAction = async (quoteId: string, action: 'ACCEPT_QUOTE' | 'REJECT_QUOTE') => {
    setActionLoading(quoteId);
    try {
      const res = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.success) {
        toast(
          action === 'ACCEPT_QUOTE'
            ? tx('تم قبول العرض وإنشاء الشحنة!', 'Quote accepted & shipment created!')
            : tx('تم رفض عرض السعر', 'Quote declined'),
          data.trackingNumber ? `#${data.trackingNumber}` : '',
          'success'
        );
        await loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const handlePaymobInstantPay = async (target: { shipmentId?: string; productOrderId?: string; currency?: string }) => {
    const lockKey = target.shipmentId || target.productOrderId || 'pay';
    setPaymobRedirecting(lockKey);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shipmentId: target.shipmentId,
          productOrderId: target.productOrderId,
          gateway: 'PAYMOB',
          currency:
            target.currency ||
            (currentUser?.countryCode === 'SA' ? 'SAR' : currentUser?.countryCode === 'AE' ? 'AED' : 'EGP'),
        }),
      });
      const data = await res.json();
      if (data.success && data.paymentUrl) {
        toast(tx('جاري تحويلك لبوابة Paymob المؤمنة...', 'Redirecting to Paymob Secure Checkout...'), '', 'gold');
        window.location.href = data.paymentUrl;
      } else {
        toast(tx('تعذر فتح بوابة Paymob', 'Could not initiate Paymob checkout'), data.error, 'error');
      }
    } catch (err: any) {
      toast(tx('خطأ في الاتصال', 'Connection error'), err.message, 'error');
    } finally {
      setPaymobRedirecting(null);
    }
  };

  const handleBankSlipUpload = async (
    target: { shipmentId?: string; productOrderId?: string },
    file: File
  ) => {
    const key = target.shipmentId || target.productOrderId || 'upload';
    setSlipUploading(key);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
      const uploadData = await uploadRes.json();
      if (!uploadData.success) {
        toast(tx('فشل رفع الإيصال', 'Receipt upload failed'), uploadData.error, 'error');
        return;
      }

      if (target.shipmentId) {
        await fetch(`/api/shipments/${target.shipmentId}/documents`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: tx('إيصال سداد بنكي / تحويل إلكتروني', 'Bank Transfer Receipt'),
            docType: 'PAYMENT_RECEIPT',
            fileUrl: uploadData.fileUrl,
          }),
        });
      } else if (target.productOrderId) {
        await fetch('/api/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productOrderId: target.productOrderId,
            gateway: 'BANK_TRANSFER',
            receiptUrl: uploadData.fileUrl,
          }),
        });
      }

      toast(
        tx('تم رفع إيصال السداد بنجاح!', 'Payment receipt uploaded!'),
        tx('جاري مراجعته واعتماده من الإدارة المالية', 'Pending Finance Desk verification'),
        'success'
      );
      await loadData();
    } catch {
      toast(tx('حدث خطأ أثناء رفع الإيصال', 'Error uploading receipt'), '', 'error');
    } finally {
      setSlipUploading(null);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileName,
          phone: profilePhone,
          whatsapp: profileWhatsapp,
          company: profileCompany,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        const merged = { ...currentUser, ...data.user };
        setCurrentUser(merged);
        localStorage.setItem('vision_user', JSON.stringify(merged));
        window.dispatchEvent(new Event('vision-auth-change'));
        setCurrentPassword('');
        setNewPassword('');
        toast(tx('تم حفظ بيانات الملف الشخصي بنجاح', 'Profile updated successfully'), '', 'success');
      } else {
        toast(tx('تعذر تحديث البيانات', 'Failed to update profile'), data.error, 'error');
      }
    } catch (err: any) {
      toast(tx('خطأ في الاتصال', 'Connection error'), err.message, 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth?action=logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('vision_user');
    window.dispatchEvent(new Event('vision-auth-change'));
    router.push('/login');
  };

  const totalShipmentsUSD = shipments.reduce((acc, s) => acc + (s.totalAmountUSD || 0), 0);
  const paidShipmentsUSD = shipments.reduce((acc, s) => acc + (s.paidAmountUSD || 0), 0);

  const chinaWarehouses = [
    {
      cityTitle: tx('مستودع إيوو الرئيسي (Yiwu Hub)', 'Yiwu Consolidation Hub'),
      badge: tx('للإكسسوارات والسلع العامة والتجميع', 'General Merchandise & LCL Consolidation'),
      addressZh: (
        settings.warehouse_yiwu_zh ||
        '收货人: VISION仓-{MARK} | 地址: 浙江省义乌市稠北街道宗泽北路515号 VISION国际物流集运仓 (外箱唛头: {MARK}) | 电话: +86 138-5790-8801'
      ).replace(/\{MARK\}/g, shippingMark),
    },
    {
      cityTitle: tx('مستودع كوانزو (Guangzhou Hub)', 'Guangzhou Regional Hub'),
      badge: tx('للملابس، الأثاث، وتجهيزات المطاعم', 'Garments, Furniture & Commercial Kitchen'),
      addressZh: (
        settings.warehouse_guangzhou_zh ||
        '收货人: VISION仓-{MARK} | 地址: 广东省广州市白云区石井大道大冈国际物流园B栋12号 (外箱唛头: {MARK}) | 电话: +86 139-2210-9902'
      ).replace(/\{MARK\}/g, shippingMark),
    },
    {
      cityTitle: tx('مستودع شينزن للإلكترونيات (Shenzhen Hub)', 'Shenzhen Tech & Solar Hub'),
      badge: tx('للإلكترونيات، الطاقة الشمسية، والأنظمة الذكية', 'Electronics, Solar Panels & Smart IoT'),
      addressZh: (
        settings.warehouse_shenzhen_zh ||
        '收货人: VISION仓-{MARK} | 地址: 广东省深圳市宝安区福永街道国际物流中心C区8号仓 (外箱唛头: {MARK}) | 电话: +86 137-1450-7703'
      ).replace(/\{MARK\}/g, shippingMark),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-6 pb-28 sm:pb-12">
      {/* ========================================================================= */}
      {/* 🚢 Merchant Executive Header with Unique China Shipping Mark */}
      {/* ========================================================================= */}
      <div className="rim-lit-capsule text-white rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-gold-400 text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {tx(
                'بوابة التاجر والمستورد المعتمدة • VISION SHIPPING & MARKET',
                'Verified Importer & Merchant Portal • VISION SHIPPING & MARKET'
              )}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            {tx('أهلاً بك،', 'Welcome back,')} {currentUser?.name || tx('شريكنا العزيز', 'Partner')}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span>{currentUser?.company || tx('حساب تجاري معتمد', 'Verified Trade Account')}</span>
            <span>•</span>
            <button
              type="button"
              onClick={() => setActiveTab('shipping_mark')}
              className="px-3 py-1 rounded-xl bg-gold-500/20 border border-gold-400/50 text-gold-300 font-mono font-black flex items-center gap-1.5 hover:bg-gold-500/30 transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>
                {tx('ماركة الشحن الصينية:', 'Shipping Mark:')} <span className="ltr-num">{shippingMark}</span>
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <Link
            href="/market"
            className="flex-1 lg:flex-none py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-black text-xs rounded-xl shadow-lg transition flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{tx('متجر المصانع', 'Factory Store')}</span>
          </Link>
          <Link
            href="/quote"
            className="flex-1 lg:flex-none py-3 px-4 bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black text-xs rounded-xl shadow-lg transition flex items-center justify-center gap-1.5"
          >
            <Ship className="w-4 h-4" />
            <span>{tx(`شحنة جديدة ${isRTL ? '⬅' : '➔'}`, 'New Shipment ➔')}</span>
          </Link>
          <button
            onClick={handleLogout}
            className="p-3 bg-navy-800 hover:bg-navy-700 text-slate-300 rounded-xl transition"
            title={tx('تسجيل الخروج', 'Sign Out')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Calm, Mobile-Friendly Portal Navigation Tabs */}
      <div className="rim-lit-capsule p-1.5 rounded-2xl flex items-center gap-1 overflow-x-auto no-scrollbar">
        {[
          {
            id: 'shipments',
            label: tx(`شحناتي (${shipments.length})`, `Shipments (${shipments.length})`),
            icon: Ship,
          },
          {
            id: 'orders',
            label: tx(`الطلبات (${orders.length})`, `Orders (${orders.length})`),
            icon: ShoppingBag,
          },
          {
            id: 'quotes',
            label: tx(`التسعير (${quotes.length})`, `Quotes (${quotes.length})`),
            icon: FileText,
          },
          {
            id: 'shipping_mark',
            label: tx('الماركة 3D', 'Mark 3D'),
            icon: Warehouse,
          },
          {
            id: 'invoices',
            label: tx('الماليات', 'Billing'),
            icon: CreditCard,
          },
          {
            id: 'profile',
            label: tx('حسابي', 'Profile'),
            icon: User,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-3 sm:px-4 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 text-navy-950 shadow-md font-black'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${active ? 'text-navy-950' : 'text-gold-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: Active 11-Stage Shipments */}
      {/* ========================================================================= */}
      {activeTab === 'shipments' && (
        <div className="space-y-4">
          {loading ? (
            <div className="h-44 rounded-3xl skeleton-shimmer" />
          ) : shipments.length > 0 ? (
            shipments.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-3xl p-6 shadow-md border border-slate-200 hover:border-gold-500/50 transition flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
              >
                <div className="space-y-3 flex-1 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-black text-base text-navy-950 bg-slate-100 px-3 py-1 rounded-xl ltr-num">
                      {s.trackingNumber}
                    </span>
                    <span className="text-xs font-bold text-gold-700 bg-gold-50 px-2.5 py-1 rounded-full border border-gold-200">
                      {s.cargoDescription}
                    </span>
                    {s.acidNumber && (
                      <span className="text-[11px] font-mono font-bold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-lg border border-emerald-200 ltr-num">
                        ACID: {s.acidNumber}
                      </span>
                    )}
                    {s.domesticAwb && (
                      <span className="text-[11px] font-mono font-bold bg-amber-50 text-amber-800 px-2.5 py-0.5 rounded-lg border border-amber-200 ltr-num">
                        AWB: {s.domesticAwb}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400 block text-[10px]">{tx('المسار', 'Route')}</span>
                      <strong>
                        {s.supplierCity} {isRTL ? '⬅' : '➔'} {s.destinationPort}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">{tx('الشحن الداخلي', 'Last-Mile Courier')}</span>
                      <strong>
                        {lang === 'ar'
                          ? s.domesticCourier?.nameAr || (s.deliveryType === 'PORT_PICKUP' ? 'استلام ميناء' : 'أسطول فيجن')
                          : s.domesticCourier?.nameEn ||
                            s.domesticCourier?.nameAr ||
                            (s.deliveryType === 'PORT_PICKUP' ? 'Port Pickup' : 'Vision Fleet')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">{tx('الحجم / الوزن', 'Volume / Weight')}</span>
                      <strong className="ltr-num">
                        {s.volumeCBM || '-'} CBM • {s.grossWeightKg || '-'} kg
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">{tx('الرصيد المالي', 'Financial Balance')}</span>
                      <strong className={`ltr-num ${s.paymentStatus === 'PAID' ? 'text-emerald-600' : 'text-amber-600'}`}>
                        ${s.paidAmountUSD} / ${s.totalAmountUSD} USD
                      </strong>
                    </div>
                  </div>

                  <div className="pt-1">
                    <div className="flex justify-between text-[11px] text-slate-500 font-bold mb-1">
                      <span>
                        {tx(`المرحلة ${s.currentStageIndex} من 11:`, `Stage ${s.currentStageIndex}/11:`)}{' '}
                        {s.currentStatusText}
                      </span>
                      <span className="ltr-num">{Math.round((s.currentStageIndex / 11) * 100)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-gold-500 to-amber-500 h-2.5 rounded-full transition-all"
                        style={{ width: `${(s.currentStageIndex / 11) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 shrink-0 w-full md:w-auto">
                  <Link
                    href={`/track?number=${s.trackingNumber}`}
                    className="py-2.5 px-5 bg-navy-950 hover:bg-navy-900 text-gold-400 font-black text-xs rounded-xl transition text-center shadow-md flex items-center justify-center gap-2"
                  >
                    <Ship className="w-4 h-4" />
                    <span>{tx('تتبع 3D والمراحل', '3D Track & Timeline')}</span>
                  </Link>

                  {paymobEnabled && s.totalAmountUSD > s.paidAmountUSD && (
                    <button
                      type="button"
                      disabled={paymobRedirecting === s.id}
                      onClick={() => handlePaymobInstantPay({ shipmentId: s.id })}
                      className="py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow flex items-center justify-center gap-1.5"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{tx('سداد فوري بـ Paymob', 'Pay via Paymob')}</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-3">
              <Ship className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">
                {tx('لا توجد شحنات جارية لحسابك حتى الآن', 'No active sea shipments yet')}
              </p>
              <Link href="/quote" className="inline-block px-5 py-2.5 bg-navy-950 text-gold-400 font-bold text-xs rounded-xl">
                {tx('اطلب شحنتك الأولى الآن', 'Request Your First Freight Quote')}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: Marketplace Sourcing Orders */}
      {/* ========================================================================= */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length > 0 ? (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white rounded-3xl p-6 shadow-md border border-slate-200 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-sm text-navy-950 ltr-num">{ord.orderNumber}</span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold bg-navy-50 text-navy-900">
                        {ord.fulfillmentMode === 'LOCAL_STOCK'
                          ? tx('⚡ تسليم مخزن محلي', '⚡ Local Stock')
                          : tx('🚢 توريد مصنع الصين', '🚢 China Factory Import')}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {tx('الوجهة:', 'Destination:')} {ord.city} ({ord.countryCode}) •{' '}
                      {tx('شركة التوصيل:', 'Courier:')}{' '}
                      {lang === 'ar'
                        ? ord.domesticCourier?.nameAr || 'معتمدة'
                        : ord.domesticCourier?.nameEn || ord.domesticCourier?.nameAr || 'Verified'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-navy-950 bg-gold-50 border border-gold-200 px-3 py-1 rounded-xl ltr-num">
                      {ord.totalLocalAmount?.toLocaleString()} {ord.currencyCode}
                    </span>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        ord.paymentStatus === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ord.paymentStatus === 'PENDING_REVIEW'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ord.paymentStatus === 'PAID'
                        ? tx('خالص السداد', 'Paid')
                        : ord.paymentStatus === 'PENDING_REVIEW'
                        ? tx('إيصال قيد المراجعة', 'Receipt Under Review')
                        : tx('بانتظار السداد', 'Payment Pending')}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {ord.items?.map((item: any) => (
                    <div key={item.id} className="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-xl">
                      <span className="font-bold text-navy-950">
                        {item.productTitle} <span className="text-slate-400 font-mono ltr-num">({item.sku})</span>
                      </span>
                      <span className="font-mono font-bold text-slate-700 ltr-num">
                        {item.quantity} × ${item.unitPriceUSD} = ${item.totalPriceUSD}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {ord.linkedShipment ? (
                    <Link
                      href={`/track?number=${ord.linkedShipment.trackingNumber}`}
                      className="text-xs font-black text-navy-950 hover:text-gold-600 flex items-center gap-1.5"
                    >
                      <Ship className="w-4 h-4 text-gold-500" />
                      <span>
                        {tx('شحنة التوريد المرتبطة:', 'Linked Sea Shipment:')}{' '}
                        <span className="ltr-num">{ord.linkedShipment.trackingNumber}</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {tx('حالة الطلب:', 'Order Status:')} {ord.status}
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    {ord.paymentStatus !== 'PAID' && paymobEnabled && (
                      <button
                        type="button"
                        onClick={() => handlePaymobInstantPay({ productOrderId: ord.id, currency: ord.currencyCode })}
                        className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>{tx('سداد عبر Paymob', 'Pay with Paymob')}</span>
                      </button>
                    )}

                    {ord.paymentStatus !== 'PAID' && (
                      <label className="cursor-pointer py-2 px-4 rounded-xl bg-navy-950 text-gold-400 font-bold text-xs flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {slipUploading === ord.id
                            ? tx('جاري الرفع...', 'Uploading...')
                            : tx('رفع إيصال تحويل', 'Upload Receipt')}
                        </span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) =>
                            e.target.files?.[0] &&
                            handleBankSlipUpload({ productOrderId: ord.id }, e.target.files[0])
                          }
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">
                {tx('لم تقم بطلب منتجات من معرض الموردين بعد', 'No marketplace supply orders yet')}
              </p>
              <Link href="/market" className="inline-block px-5 py-2.5 bg-emerald-500 text-navy-950 font-black text-xs rounded-xl">
                {tx('تصفح معرض المصانع المعتمدة الآن', 'Explore Factory Marketplace')}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: Quote Requests */}
      {/* ========================================================================= */}
      {activeTab === 'quotes' && (
        <div className="space-y-4">
          {quotes.length > 0 ? (
            quotes.map((q) => (
              <div key={q.id} className="bg-white rounded-3xl p-6 shadow-md border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b pb-4">
                  <div>
                    <span className="font-mono font-black text-sm text-navy-950 block ltr-num">{q.requestNumber}</span>
                    <span className="text-xs text-slate-500">
                      {tx('تاريخ الطلب:', 'Requested:')}{' '}
                      <span className="ltr-num">
                        {new Date(q.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                      </span>
                    </span>
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      q.status === 'ACCEPTED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : q.status === 'QUOTED'
                        ? 'bg-blue-100 text-blue-800 animate-pulse'
                        : q.status === 'REJECTED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {q.status === 'ACCEPTED'
                      ? tx('تم قبول العرض وتحويله لشحنة', 'Accepted & Converted to Shipment')
                      : q.status === 'QUOTED'
                      ? tx('عرض سعر جاهز بانتظار موافقتك', 'Quotation Ready for Approval')
                      : q.status === 'REJECTED'
                      ? tx('مرفوض', 'Declined')
                      : tx('قيد مراجعة قسم التسعير', 'Under Pricing Desk Review')}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">{tx('المسار:', 'Route:')}</span>
                    <strong className="text-slate-800">
                      {q.supplierCity} {isRTL ? '⬅' : '➔'} {q.destinationPort}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tx('النوع:', 'Mode:')}</span>
                    <strong className="text-slate-800">{q.shippingType}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tx('البضاعة:', 'Commodity:')}</span>
                    <strong className="text-slate-800">{q.cargoType}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tx('الحجم / الوزن:', 'Volume / Weight:')}</span>
                    <strong className="text-slate-800 ltr-num">
                      {q.volumeCBM || '-'} CBM • {q.grossWeight || '-'} kg
                    </strong>
                  </div>
                </div>

                {q.status === 'QUOTED' && (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-navy-950 to-navy-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] text-gold-400 font-bold block">
                        {tx('عرض السعر الرسمي المعتمد:', 'Official Binding Freight Quotation:')}
                      </span>
                      <div className="flex items-baseline gap-2 ltr-num">
                        <span className="text-3xl font-black text-white">${q.quotedPriceUSD?.toLocaleString()}</span>
                        <span className="text-xs text-slate-300">USD</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">
                        {q.quoteNotes || tx('يشمل النولون البحري والمصاريف المحلية', 'Includes ocean freight & terminal handling')}{' '}
                        • {tx('الإبحار:', 'Transit:')} {q.estimatedTransitDays}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setSelectedQuoteForPdf(q)}
                        className="py-2.5 px-4 bg-navy-800 hover:bg-navy-700 text-gold-400 border border-gold-500/30 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                      >
                        <Printer className="w-4 h-4" />
                        <span>{tx('عرض سعر PDF', 'PDF Quotation')}</span>
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading === q.id}
                        onClick={() => handleQuoteAction(q.id, 'ACCEPT_QUOTE')}
                        className="flex-1 sm:flex-none py-2.5 px-5 bg-gradient-to-r from-gold-500 to-amber-500 text-navy-950 font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{tx('قبول وبدء الشحن', 'Approve & Book Shipment')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-600">
                {tx('لا توجد طلبات عروض أسعار سابقة', 'No freight quotation requests yet')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: 3D Metallic VIP Shipping Mark Card & Chinese Warehouses */}
      {/* ========================================================================= */}
      {activeTab === 'shipping_mark' && (
        <div className="space-y-6">
          <div className="aurora-hero-bg text-white rounded-3xl p-6 sm:p-8 border border-gold-500/40 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="text-xs font-black text-gold-400 uppercase tracking-wider block">
                {tx(
                  'بطاقة التكويد المخزني الذكي ثلاثية الأبعاد (3D VIP Carton Pass)',
                  '3D Interactive Smart Carton Shipping Mark Pass'
                )}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black">
                {tx('كود ماركة الشحن الخاص بك:', 'Your Exclusive Carton Mark:')}{' '}
                <span className="text-gold-400 font-mono ltr-num">{shippingMark}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {tx(
                  'حرّك البطاقة ثلاثية الأبعاد أو اضغط عليها لقلبها ونسخ عنوان مستودعاتنا في الصين مباشرة! أرسل العنوان لموردك على WeChat واطلب منه لصق ملصق الكراتين الرسمي.',
                  'Tilt or tap the 3D metallic card to flip it and copy your China consolidation warehouse address! Send it to your supplier on WeChat along with the printable PDF carton label.'
                )}
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopyText(shippingMark, tx('كود ماركة الشحن', 'Shipping Mark'))}
                  className="py-3 px-5 rounded-2xl bg-navy-800 hover:bg-navy-700 border border-gold-500/30 text-gold-400 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <Copy className="w-4 h-4" />
                  <span>
                    {tx('نسخ الكود', 'Copy Mark')} (<span className="ltr-num">{shippingMark}</span>)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCartonLabelModal(true)}
                  className="py-3 px-5 rounded-2xl bg-gradient-to-r from-gold-500 to-amber-500 text-navy-950 font-black text-xs shadow-lg flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>{tx('طباعة ملصق الكراتين للمصنع PDF', 'Print Factory Carton Label PDF')}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <VipShippingMarkCard3D
                shippingMark={shippingMark}
                merchantName={currentUser?.name || 'Vision VIP Merchant'}
                countryCode={currentUser?.countryCode || 'EG'}
                onCopy={() =>
                  toast(
                    tx('تم النسخ للحافظة', 'Copied to clipboard'),
                    tx('جاهز للإرسال للمصنع الصيني', 'Ready to send to your supplier'),
                    'gold'
                  )
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {chinaWarehouses.map((wh, i) => (
              <div
                key={i}
                className="bg-white rounded-3xl p-5 border border-slate-200 shadow-md flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <span className="text-[10px] font-bold bg-gold-50 text-gold-700 border border-gold-200 px-2.5 py-0.5 rounded-full">
                    {wh.badge}
                  </span>
                  <h3 className="text-base font-black text-navy-950">{wh.cityTitle}</h3>
                  <div
                    dir="ltr"
                    className="p-3.5 rounded-2xl bg-slate-900 text-amber-300 font-mono text-xs leading-relaxed select-all"
                  >
                    {wh.addressZh}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyText(wh.addressZh, wh.cityTitle)}
                  className="w-full py-2.5 rounded-xl bg-navy-950 hover:bg-navy-900 text-gold-400 font-black text-xs flex items-center justify-center gap-2 transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{tx('نسخ العنوان بالصينية لإرساله للمورد', 'Copy Chinese Address for Supplier')}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: Financial Ledger & Dual Payment */}
      {/* ========================================================================= */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-slate-400 font-bold">
                {tx('إجمالي مطالبات الشحن', 'Total Freight Billed')}
              </span>
              <div className="text-2xl font-black text-navy-950 mt-1 ltr-num">
                ${totalShipmentsUSD.toLocaleString()} USD
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-emerald-600 font-bold">
                {tx('المدفوع والمعتمد', 'Verified Paid')}
              </span>
              <div className="text-2xl font-black text-emerald-600 mt-1 ltr-num">
                ${paidShipmentsUSD.toLocaleString()} USD
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-amber-600 font-bold">
                {tx('الرصيد المتبقي', 'Remaining Balance')}
              </span>
              <div className="text-2xl font-black text-amber-600 mt-1 ltr-num">
                ${Math.max(0, totalShipmentsUSD - paidShipmentsUSD).toLocaleString()} USD
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-black text-base text-navy-950">
                  {tx('سداد مستحقات الشحن والتوريد', 'Settle Freight & Supply Invoices')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {paymobEnabled
                    ? tx(
                        'متاح السداد الإلكتروني الفوري عبر بوابة Paymob أو عبر التحويل البنكي وإنستاباي.',
                        'Pay instantly online via Paymob or upload a bank transfer / InstaPay slip.'
                      )
                    : tx(
                        'سدد عبر التحويل البنكي أو إنستاباي وارفع صورة الإيصال ليتم اعتماده فوراً.',
                        'Settle via Bank Transfer or InstaPay and attach your transfer slip.'
                      )}
                </p>
              </div>
              {settings.instapay_address && (
                <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-mono font-bold text-amber-900 ltr-num">
                  InstaPay: {settings.instapay_address}
                </span>
              )}
            </div>

            <div className="space-y-3 pt-2">
              {shipments.map((s) => {
                const remaining = Math.max(0, (s.totalAmountUSD || 0) - (s.paidAmountUSD || 0));
                return (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl bg-slate-50 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div>
                      <span className="font-mono font-black text-sm text-navy-950 block ltr-num">
                        {s.trackingNumber}
                      </span>
                      <span className="text-xs text-slate-500">
                        {tx('الإجمالي:', 'Total:')} <span className="ltr-num">${s.totalAmountUSD || 0} USD</span> •{' '}
                        {tx('المسدد:', 'Paid:')} <span className="ltr-num">${s.paidAmountUSD || 0} USD</span> •{' '}
                        <strong className={`ltr-num ${remaining > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                          {tx('المتبقي:', 'Due:')} ${remaining} USD
                        </strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {remaining > 0 ? (
                        <>
                          {paymobEnabled && (
                            <button
                              type="button"
                              disabled={paymobRedirecting === s.id}
                              onClick={() => handlePaymobInstantPay({ shipmentId: s.id })}
                              className="py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow flex items-center gap-1.5"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>{tx('ادفع الآن عبر Paymob', 'Pay Now via Paymob')}</span>
                            </button>
                          )}

                          <label className="cursor-pointer py-2 px-4 bg-navy-950 hover:bg-navy-900 text-gold-400 font-bold text-xs rounded-xl transition flex items-center gap-2">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {slipUploading === s.id
                                ? tx('جاري الرفع...', 'Uploading...')
                                : tx('رفع إيصال بنكي', 'Upload Bank Slip')}
                            </span>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleBankSlipUpload({ shipmentId: s.id }, f);
                              }}
                            />
                          </label>
                        </>
                      ) : (
                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>{tx('خالص السداد بالكامل', 'Fully Settled')}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: Profile & Security */}
      {/* ========================================================================= */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-slate-200 max-w-2xl mx-auto space-y-6">
          <div>
            <h3 className="font-black text-xl text-navy-950">
              {tx('إعدادات الحساب والملف الشخصي', 'Account Profile & Security')}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {tx('تعديل بيانات الاتصال وكلمة المرور الخاصة بك', 'Update your contact numbers and password')}
            </p>
          </div>

          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('الاسم الكامل', 'Full Name')}
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('اسم الشركة / المؤسسة', 'Company Name')}
                </label>
                <input
                  type="text"
                  value={profileCompany}
                  onChange={(e) => setProfileCompany(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('رقم الهاتف', 'Mobile Phone')}
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('رقم واتساب للإشعارات التلقائية', 'WhatsApp Number for Alerts')}
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={profileWhatsapp}
                  onChange={(e) => setProfileWhatsapp(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <div className="pt-4 border-t space-y-3">
              <span className="text-xs font-bold text-navy-950 block">
                {tx('تغيير كلمة المرور (اختياري):', 'Change Password (Optional):')}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="password"
                  dir="ltr"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={tx('كلمة المرور الحالية', 'Current password')}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-semibold outline-none focus:border-gold-500"
                />
                <input
                  type="password"
                  dir="ltr"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={tx('كلمة المرور الجديدة (6 أحرف على الأقل)', 'New password (min 6 chars)')}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-semibold outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="w-full py-3 bg-navy-950 hover:bg-navy-900 text-gold-400 font-black text-xs rounded-xl transition shadow-md"
            >
              {profileSaving
                ? tx('جاري الحفظ...', 'Saving...')
                : tx('حفظ بيانات الملف الشخصي', 'Save Profile Changes')}
            </button>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: Industrial 4x6 Dual Code128 + QR Thermal Carton Label */}
      {/* ========================================================================= */}
      <ThermalBarcodeLabelModal
        open={showCartonLabelModal}
        onClose={() => setShowCartonLabelModal(false)}
        code={shippingMark}
        secondaryMark={shippingMark}
        consigneeName={currentUser?.name || 'VISION IMPORTER'}
        originText="YIWU / GUANGZHOU / SHENZHEN HUB"
        destinationText={
          currentUser?.countryCode === 'SA'
            ? 'SAUDI ARABIA (JED/DMM)'
            : currentUser?.countryCode === 'AE'
            ? 'UAE (JEBEL ALI)'
            : 'EGYPT (SOKHNA/ALEX)'
        }
        cargoSummary={currentUser?.company || 'COMMERCIAL MERCHANDISE'}
        weightText="SCAN AT HUB"
        cbmText="LASER AUDIT"
      />

      {/* ========================================================================= */}
      {/* MODAL 2: Official Printable Maritime Quotation PDF (z-[90]) */}
      {/* ========================================================================= */}
      {selectedQuoteForPdf && (
        <div
          onClick={() => setSelectedQuoteForPdf(null)}
          className="fixed inset-0 !mt-0 z-[90] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 space-y-6"
          >
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-3" dir="ltr">
                <div className="w-12 h-12 rounded-2xl bg-navy-950 text-gold-400 flex items-center justify-center font-bold">
                  <Ship className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-navy-950">VISION SHIPPING & TRADE</h2>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                    Official Maritime Freight Quotation • China to MENA
                  </p>
                </div>
              </div>
              <div className="text-end">
                <span className="text-xs font-mono font-bold text-navy-950 block ltr-num">
                  {selectedQuoteForPdf.requestNumber}
                </span>
                <span className="text-[10px] text-slate-400 ltr-num">
                  {new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border">
              <div>
                <span className="text-slate-400 block text-[10px]">{tx('العميل:', 'Client:')}</span>
                <strong className="text-navy-950">
                  {currentUser?.name} (<span className="ltr-num">{shippingMark}</span>)
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">{tx('المسار الملاحي:', 'Corridor:')}</span>
                <strong className="text-navy-950">
                  {selectedQuoteForPdf.supplierCity} ➔ {selectedQuoteForPdf.destinationPort}
                </strong>
              </div>
            </div>

            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="bg-navy-950 text-white">
                  <th className="p-2.5 text-start">{tx('البند والخدمة', 'Service Item')}</th>
                  <th className="p-2.5 text-end">USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-2.5 font-bold">{tx('نولون الشحن البحري الدولي', 'International Ocean Freight')}</td>
                  <td className="p-2.5 text-end font-mono font-bold ltr-num">${selectedQuoteForPdf.seaFreightCost || 0}</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold">{tx('مصاريف الاستلام والتجميع بالصين', 'China Origin & Consolidation Charges')}</td>
                  <td className="p-2.5 text-end font-mono ltr-num">${selectedQuoteForPdf.originCharges || 0}</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold">{tx('مصاريف الميناء والتفريغ', 'Destination Port & THC Charges')}</td>
                  <td className="p-2.5 text-end font-mono ltr-num">${selectedQuoteForPdf.destCharges || 0}</td>
                </tr>
                <tr className="bg-gold-50 font-black text-navy-950">
                  <td className="p-3 text-sm">{tx('الإجمالي المعتمد النهائي', 'Total Approved Quotation')}</td>
                  <td className="p-3 text-end text-base font-mono ltr-num">
                    ${selectedQuoteForPdf.quotedPriceUSD?.toLocaleString()} USD
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setSelectedQuoteForPdf(null)}
                className="py-2.5 px-5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
              >
                {tx('إغلاق', 'Close')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 px-6 bg-navy-950 text-gold-400 font-bold text-xs rounded-xl shadow-lg flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>{tx('طباعة / حفظ كملف PDF', 'Print / Save as PDF')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
