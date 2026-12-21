'use client';

import React, { useState, useEffect, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from '@/lib/i18n';
import {
  Search,
  CheckCircle2,
  Clock,
  MapPin,
  Truck,
  FileText,
  Download,
  Anchor,
  AlertCircle,
  Eye,
  X,
  Globe2,
  Ship,
  QrCode,
} from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';
import TouchStageCarousel from '@/components/futuristic/TouchStageCarousel';
import ThermalBarcodeLabelModal from '@/components/futuristic/ThermalBarcodeLabelModal';
import { localizeLogisticsText } from '@/lib/three-cleanup';
import { ModernRadarTrackIcon } from '@/components/ui/ModernIcons';

const MapLibreMaritimeGlobe = dynamic(
  () => import('@/components/futuristic/MapLibreMaritimeGlobe'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[380px] rounded-3xl bg-navy-950 border border-gold-500/30 animate-pulse flex items-center justify-center text-gold-400 text-xs font-bold">
        Initializing 3D GIS Maritime Globe...
      </div>
    ),
  }
);

const VesselOceanTwin3D = dynamic(() => import('@/components/three/VesselOceanTwin3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[250px] rounded-3xl bg-navy-950 border border-navy-800 animate-pulse" />
  ),
});

function TrackContent() {
  const { lang, t, tx, isRTL } = useTranslation();
  const searchParams = useSearchParams();
  const [trackingInput, setTrackingInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [shipment, setShipment] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const { toast } = useToast();
  const [deliveryChoice, setDeliveryChoice] = useState<'PORT_PICKUP' | 'WAREHOUSE_DELIVERY'>('PORT_PICKUP');
  const [warehouseAddress, setWarehouseAddress] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [domesticCouriers, setDomesticCouriers] = useState<any[]>([]);
  const [selectedCourierId, setSelectedCourierId] = useState('');
  const [lightboxImage, setLightboxImage] = useState<{ title: string; url: string } | null>(null);
  const [focusedStageIndex, setFocusedStageIndex] = useState<number>(7);
  const [visualMode, setVisualMode] = useState<'GIS_RADAR' | 'VESSEL_TWIN'>('GIS_RADAR');
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [deliveryUpdating, setDeliveryUpdating] = useState(false);
  const [deliverySuccess, setDeliverySuccess] = useState(false);

  // Escape Key listener for high-res Lightbox
  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const fetchTracking = async (numberToFetch: string, silent = false) => {
    if (!numberToFetch) return;
    if (!silent) {
      setLoading(true);
      setErrorMsg('');
    }

    try {
      const res = await fetch(`/api/track/${encodeURIComponent(numberToFetch)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (data.success && data.shipment) {
        setShipment(data.shipment);
        if (!silent) {
          setFocusedStageIndex(data.shipment.currentStageIndex || 1);
          setDeliveryChoice(data.shipment.deliveryType || 'PORT_PICKUP');
          setWarehouseAddress(data.shipment.warehouseAddress || '');
          setDeliveryPhone(data.shipment.deliveryPhone || data.shipment.clientPhone || '');
          setSelectedCourierId(data.shipment.domesticCourierId || '');
          fetch(`/api/couriers?country=${data.shipment.destinationCountry || 'EG'}`)
            .then((r) => r.json())
            .then((cData) => {
              if (cData.success) setDomesticCouriers(cData.couriers || []);
            })
            .catch(() => {});
        }
      } else if (!silent) {
        setShipment(null);
        setErrorMsg(data.error || tx('لم يتم العثور على شحنة بهذا الرقم', 'No shipment found with this tracking number'));
      }
    } catch (err: any) {
      if (!silent) {
        setErrorMsg(err.message || tx('فشل الاتصال بنظام التتبع', 'Tracking connection error'));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const num = searchParams.get('number');
    if (num) {
      setTrackingInput(num);
      fetchTracking(num);
    } else {
      setTrackingInput('VS-2026-1001');
      fetchTracking('VS-2026-1001');
    }
  }, [searchParams]);

  // Live Auto-Refresh every 15s (pauses automatically when tab is hidden)
  useEffect(() => {
    const activeNum = shipment?.trackingNumber || searchParams.get('number') || '';
    if (!activeNum) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      fetchTracking(activeNum, true);
    }, 15000);
    return () => clearInterval(timer);
  }, [shipment?.trackingNumber, searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackingInput.trim()) {
      fetchTracking(trackingInput.trim());
    }
  };

  const handleSaveDelivery = async () => {
    if (!shipment) return;
    setDeliveryUpdating(true);
    setDeliverySuccess(false);

    try {
      const res = await fetch(`/api/shipments/${shipment.id}/delivery`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryType: deliveryChoice,
          warehouseAddress: deliveryChoice === 'WAREHOUSE_DELIVERY' ? warehouseAddress : null,
          deliveryPhone: deliveryChoice === 'WAREHOUSE_DELIVERY' ? deliveryPhone : null,
          domesticCourierId: deliveryChoice === 'WAREHOUSE_DELIVERY' ? selectedCourierId || null : null,
          deliveryCostUSD: deliveryChoice === 'WAREHOUSE_DELIVERY' ? 180 : 0,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setDeliverySuccess(true);
        setShipment(data.shipment);
        toast(
          tx('تم حفظ تفضيل الاستلام والتوصيل بنجاح', 'Delivery preference updated'),
          '',
          'success'
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeliveryUpdating(false);
    }
  };

  const currentStageObj = shipment?.stages?.find((st: any) => st.stageIndex === shipment.currentStageIndex);
  const currentStageLocalized = currentStageObj
    ? lang === 'en'
      ? currentStageObj.titleEn || currentStageObj.titleAr
      : lang === 'zh'
      ? currentStageObj.titleZh || currentStageObj.titleAr
      : currentStageObj.titleAr
    : shipment?.currentStatusText;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-6 sm:space-y-8 pb-28 sm:pb-12">
      {/* Glossy Liquid-Glass Satellite Search Header */}
      <div className="rim-lit-capsule rounded-3xl p-6 sm:p-8 text-white">
        <div className="text-center max-w-xl mx-auto mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-400/15 border border-sky-400/40 mb-3 shadow-lg">
            <ModernRadarTrackIcon className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{t('trackPageTitle')}</h1>
          <p className="text-xs sm:text-sm text-sky-100/85 mt-1">{t('trackPageSub')}</p>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center rounded-full bg-[#030D24]/85 border border-sky-400/35 p-1.5 max-w-lg mx-auto shadow-[0_14px_38px_rgba(1,6,18,0.75)] focus-within:border-gold-400 transition"
        >
          <input
            type="text"
            dir="ltr"
            placeholder={t('trackInputPlaceholder')}
            value={trackingInput}
            onChange={(e) => setTrackingInput(e.target.value)}
            className="flex-1 min-w-0 py-2.5 px-4 bg-transparent outline-none font-black text-white placeholder:text-slate-300/80 text-sm uppercase placeholder:normal-case"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 font-black rounded-full transition shadow-lg shrink-0 text-xs sm:text-sm flex items-center gap-2"
          >
            {loading ? <span className="animate-spin">⌛</span> : <Search className="w-4 h-4 stroke-[2.6]" />}
            <span>{t('searchBtnText')}</span>
          </button>
        </form>

        <div className="flex items-center justify-center gap-2 mt-3.5 text-xs text-sky-200">
          <span>{tx('أرقام جاهزة للتجربة:', 'Live Demo Shipments:', '示例运单:')}</span>
          <button
            type="button"
            onClick={() => {
              setTrackingInput('VS-2026-1001');
              fetchTracking('VS-2026-1001');
            }}
            className="px-3 py-0.5 rounded-full bg-white/10 hover:bg-gold-400 hover:text-navy-950 text-gold-300 font-mono font-bold transition ltr-num"
          >
            VS-2026-1001
          </button>
          <button
            type="button"
            onClick={() => {
              setTrackingInput('VS-2026-1002');
              fetchTracking('VS-2026-1002');
            }}
            className="px-3 py-0.5 rounded-full bg-white/10 hover:bg-emerald-400 hover:text-navy-950 text-emerald-300 font-mono font-bold transition ltr-num"
          >
            VS-2026-1002
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Shipment Results */}
      {shipment && (
        <div className="space-y-6 animate-fadeIn">
          {/* Unified Primary 3D View Switcher (3D GIS Globe Radar vs 3D Vessel Digital Twin) */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-navy-950 text-white px-4 py-2.5 rounded-2xl border border-gold-500/30 shadow-lg">
            <span className="text-xs font-black text-gold-400">
              {tx('منظور الرصد الملاحي الحي:', 'Live Spatial Telemetry View:')}
            </span>
            <div className="flex items-center gap-1.5 bg-navy-900 p-1 rounded-xl border border-navy-800">
              <button
                type="button"
                onClick={() => setVisualMode('GIS_RADAR')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1.5 ${
                  visualMode === 'GIS_RADAR'
                    ? 'bg-gold-500 text-navy-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>{tx('رادار الخريطة الجغرافية 3D', '3D GIS Naval Globe')}</span>
              </button>
              <button
                type="button"
                onClick={() => setVisualMode('VESSEL_TWIN')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1.5 ${
                  visualMode === 'VESSEL_TWIN'
                    ? 'bg-emerald-400 text-navy-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Ship className="w-3.5 h-3.5" />
                <span>{tx('التوأم الرقمي للسفينة 3D', '3D Vessel Digital Twin')}</span>
              </button>
            </div>
          </div>

          {visualMode === 'GIS_RADAR' ? (
            <MapLibreMaritimeGlobe
              shipment={shipment}
              focusedStageIndex={focusedStageIndex}
              onSelectStage={(idx) => setFocusedStageIndex(idx)}
            />
          ) : (
            <VesselOceanTwin3D
              currentStageIndex={focusedStageIndex || shipment.currentStageIndex || 1}
              vesselName={shipment.vesselName || 'COSCO SHIPPING GEMINI'}
              trackingNumber={shipment.trackingNumber}
              shippingMode={localizeLogisticsText(shipment.shippingType || 'FCL', lang, 'general')}
            />
          )}

          {/* Touch-Swipeable 11-Stage Deck (Embla + Framer Motion + Vaul Sheet) */}
          <TouchStageCarousel
            shipment={shipment}
            focusedStageIndex={focusedStageIndex}
            onFocusStage={(idx) => setFocusedStageIndex(idx)}
          />

          {/* Master Summary Card */}
          <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-navy-800 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-navy-800 pb-6">
              <div>
                <span className="text-xs text-gold-400 font-bold tracking-wider uppercase block mb-1">
                  {t('officialTrackNo')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white ltr-num">
                  {shipment.trackingNumber}
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  {t('clientLabel')} {localizeLogisticsText(shipment.clientName, lang, 'general')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-gold-500/20 border border-gold-400/40 text-gold-300 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-gold-400 animate-ping"></span>
                  <span>
                    {t('currentStageBadge')} {currentStageLocalized}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBarcodeModal(true)}
                  className="px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-gold-500 hover:text-navy-950 border border-gold-400/40 text-gold-300 text-xs font-black transition flex items-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{tx('بوليصة الباركود QR', 'Barcode Waybill')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-xs sm:text-sm">
              <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                <span className="text-slate-400 block text-[11px]">{t('shippingTypeLabel')}</span>
                <strong className="text-white font-bold">
                  {localizeLogisticsText(shipment.shippingType, lang, 'general')}
                </strong>
              </div>

              <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                <span className="text-slate-400 block text-[11px]">{t('destPortLabel')}</span>
                <strong className="text-gold-400 font-bold">
                  {localizeLogisticsText(shipment.destinationPort, lang, 'general')}
                </strong>
              </div>

              <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                <span className="text-slate-400 block text-[11px]">{t('containerNoLabel')}</span>
                <strong className="text-white font-mono font-bold ltr-num">
                  {shipment.containerNumber || tx('قيد التخصيص', 'Pending Allocation')}
                </strong>
              </div>

              <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                <span className="text-slate-400 block text-[11px]">{t('vesselLabel')}</span>
                <strong className="text-white font-bold ltr-num">{shipment.vesselName || 'COSCO / Maersk'}</strong>
              </div>
            </div>

            {/* Customs Pre-Registration ACI / SABER Badge */}
            <div className="mt-4 p-3 rounded-2xl bg-navy-900/90 border border-emerald-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="text-slate-300 font-medium">
                  {tx(
                    'منظومة التسجيل المسبق للشحنات (ACID / SABER):',
                    'Customs Pre-Clearance Registration (ACID / SABER):'
                  )}
                </span>
                <strong className="text-emerald-400 font-mono tracking-wider font-bold ltr-num">
                  {shipment.acidNumber || '2026-981240182749102'}
                </strong>
              </div>
              <span className="bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-emerald-500/30">
                ✓ {tx('معتمد للإفراج الجمركي', 'Verified for Customs Release')}
              </span>
            </div>

            <div className="mt-6 pt-4 border-t border-navy-800 flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <Anchor className="w-4 h-4 text-gold-400" />
                {tx('من:', 'Origin:')} {localizeLogisticsText(shipment.supplierCity, lang, 'general')}
              </span>
              <span className="text-gold-400 font-bold">══════ 🚢 ══════</span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-400" />
                {tx('إلى:', 'Destination:')} {localizeLogisticsText(shipment.destinationPort, lang, 'general')}
              </span>
            </div>
          </div>

          {/* Delivery Preference Box */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 space-y-6">
            <div className="border-b pb-4">
              <span className="text-xs text-gold-600 font-bold tracking-wider uppercase block">
                {t('deliveryOptionsTitle')}
              </span>
              <h3 className="text-lg font-black text-navy-950 mt-1">{t('deliveryOptionsHeader')}</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDeliveryChoice('PORT_PICKUP')}
                className={`p-5 rounded-2xl border-2 text-start transition flex flex-col justify-between ${
                  deliveryChoice === 'PORT_PICKUP'
                    ? 'border-gold-500 bg-gold-50/60 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center mb-3">
                    <Anchor className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-navy-950 text-base">{t('optPortPickup')}</h4>
                  <p className="text-xs text-slate-500 mt-1">{t('optPortPickupSub')}</p>
                </div>
                <span className="text-xs font-bold text-emerald-600 mt-4 block">
                  ✓ {tx('بدون تكلفة نقل داخلي إضافية', 'Zero extra inland transport fee')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryChoice('WAREHOUSE_DELIVERY')}
                className={`p-5 rounded-2xl border-2 text-start transition flex flex-col justify-between ${
                  deliveryChoice === 'WAREHOUSE_DELIVERY'
                    ? 'border-gold-500 bg-gold-50/60 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-navy-950 flex items-center justify-center mb-3">
                    <Truck className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-navy-950 text-base">{t('optWarehouseDelivery')}</h4>
                  <p className="text-xs text-slate-500 mt-1">{t('optWarehouseDeliverySub')}</p>
                </div>
                <span className="text-xs font-bold text-amber-700 mt-4 block">
                  ⚡ {tx('نقل داخلي آمن وسريع لباب المخزن', 'Insured last-mile delivery to your doorstep')}
                </span>
              </button>
            </div>

            {deliveryChoice === 'WAREHOUSE_DELIVERY' && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 animate-fadeIn">
                {domesticCouriers.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {tx('شركة الشحن الداخلي المفضلة', 'Preferred Domestic Courier')}
                    </label>
                    <select
                      value={selectedCourierId}
                      onChange={(e) => setSelectedCourierId(e.target.value)}
                      className="w-full p-3 border rounded-xl font-bold text-slate-800 text-xs bg-white outline-none focus:border-gold-500"
                    >
                      <option value="">
                        {tx('اختيار تلقائي عبر إدارة العمليات', 'Auto-assign via Operations Desk')}
                      </option>
                      {domesticCouriers.map((cr) => (
                        <option key={cr.id} value={cr.id}>
                          {lang === 'ar' ? cr.nameAr : cr.nameEn || cr.nameAr} (
                          {localizeLogisticsText(cr.estimatedDays, lang, 'sla')})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <label className="block text-xs font-bold text-slate-700">{t('warehouseAddressLabel')}</label>
                <input
                  type="text"
                  placeholder={tx(
                    'مثال: مدينة العاشر من رمضان - المنطقة الصناعية B4 - مخزن رقم 12',
                    'e.g. Industrial Zone B4 - Warehouse #12'
                  )}
                  value={warehouseAddress}
                  onChange={(e) => setWarehouseAddress(e.target.value)}
                  className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 bg-white outline-none"
                />

                <label className="block text-xs font-bold text-slate-700">{t('deliveryPhoneLabel')}</label>
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="+201012345678"
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                  className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 bg-white outline-none"
                />

                <button
                  type="button"
                  onClick={handleSaveDelivery}
                  disabled={deliveryUpdating}
                  className="py-2.5 px-5 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition shadow-md"
                >
                  {deliveryUpdating ? tx('جاري الحفظ...', 'Saving...') : t('saveDeliveryBtn')}
                </button>

                {deliverySuccess && (
                  <span className="text-xs font-bold text-emerald-600 block">
                    ✓ {tx('تم حفظ طلب التوصيل الداخلي بنجاح!', 'Doorstep delivery details saved!')}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Shipment Documents & Inspection Photos */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200">
            <h3 className="text-lg font-black text-navy-950 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-gold-500" />
              {t('docsTitle')}
            </h3>

            {shipment.documents && shipment.documents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {shipment.documents.map((doc: any) => (
                  <div
                    key={doc.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between hover:border-gold-500 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center font-bold text-xs ltr-num">
                        {doc.docType === 'INSPECTION_PHOTO' ? 'IMG' : 'PDF'}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-navy-950">
                          {localizeLogisticsText(doc.title, lang, 'general')}
                        </h4>
                        <span className="text-[10px] text-slate-500 ltr-num">
                          {doc.fileSize || tx('ملف رقمي موثق', 'Verified Document')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(doc.docType === 'INSPECTION_PHOTO' || doc.fileUrl?.startsWith('http')) && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage({ title: doc.title, url: doc.fileUrl })}
                          className="p-2 rounded-xl bg-navy-950 text-gold-400 hover:bg-navy-800 transition"
                          title={tx('معاينة مكبرة', 'Preview')}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-200 hover:bg-gold-400 hover:text-navy-950 transition"
                        title={tx('عرض / تحميل', 'Download')}
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">
                {tx(
                  'لا توجد مستندات مرفوعة بعد لهذه الشحنة. سيتم إضافتها فور صدورها من الجمارك والخط الملاحي.',
                  'No documents uploaded yet. Bills of lading & inspection photos appear here once issued.'
                )}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Industrial Dual Code128 + QR Thermal Barcode Label Modal */}
      {shipment && (
        <ThermalBarcodeLabelModal
          open={showBarcodeModal}
          onClose={() => setShowBarcodeModal(false)}
          code={shipment.trackingNumber}
          secondaryMark={shipment.containerNumber || 'VISION-VIP'}
          consigneeName={shipment.clientName || 'VISION IMPORTER'}
          originText={`${shipment.supplierCity || 'YIWU'}, CHINA`}
          destinationText={shipment.destinationPort || 'EGYPT PORT'}
          cargoSummary={shipment.cargoDescription || shipment.shippingType}
          weightText={shipment.grossWeightKg ? `${shipment.grossWeightKg} KG` : 'FCL'}
          cbmText={shipment.volumeCBM ? `${shipment.volumeCBM} CBM` : 'STD'}
        />
      )}

      {/* High-Res Inspection Lightbox Modal (z-[90]) */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 !mt-0 z-[90] bg-navy-950/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-navy-900 border border-gold-500/40 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-navy-800 text-white">
              <span className="text-xs sm:text-sm font-black text-gold-400">{lightboxImage.title}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close"
                className="p-1.5 rounded-xl bg-navy-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-black flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-h-[70vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-slate-500 font-bold">Loading 3D Tracking...</div>}>
      <TrackContent />
    </Suspense>
  );
}
