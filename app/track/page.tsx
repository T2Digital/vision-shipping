'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from '@/lib/i18n';
import { 
  Search, 
  Ship, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Truck, 
  FileText, 
  Download, 
  ShieldCheck, 
  Anchor, 
  AlertCircle,
  Building,
  Calendar,
  Layers,
  ChevronDown,
  ExternalLink
} from 'lucide-react';

function TrackContent() {
  const { lang, t } = useTranslation();
  const searchParams = useSearchParams();
  const [trackingInput, setTrackingInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [shipment, setShipment] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Delivery toggle modal
  const [deliveryChoice, setDeliveryChoice] = useState<'PORT_PICKUP' | 'WAREHOUSE_DELIVERY'>('PORT_PICKUP');
  const [warehouseAddress, setWarehouseAddress] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryUpdating, setDeliveryUpdating] = useState(false);
  const [deliverySuccess, setDeliverySuccess] = useState(false);

  const fetchTracking = async (numberToFetch: string) => {
    if (!numberToFetch) return;
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch(`/api/track/${encodeURIComponent(numberToFetch)}`);
      const data = await res.json();
      if (data.success && data.shipment) {
        setShipment(data.shipment);
        setDeliveryChoice(data.shipment.deliveryType || 'PORT_PICKUP');
        setWarehouseAddress(data.shipment.warehouseAddress || '');
        setDeliveryPhone(data.shipment.deliveryPhone || data.shipment.clientPhone || '');
      } else {
        setShipment(null);
        setErrorMsg(data.error || 'لم يتم العثور على شحنة بهذا الرقم');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل الاتصال بنظام التتبع');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const num = searchParams.get('number');
    if (num) {
      setTrackingInput(num);
      fetchTracking(num);
    } else {
      // Default initial load with sample shipment
      setTrackingInput('VS-2026-1001');
      fetchTracking('VS-2026-1001');
    }
  }, [searchParams]);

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
          deliveryCostUSD: deliveryChoice === 'WAREHOUSE_DELIVERY' ? 180 : 0,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setDeliverySuccess(true);
        setShipment(data.shipment);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeliveryUpdating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-6 sm:space-y-8 pb-28 sm:pb-12">
      {/* Search Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200">
        <div className="text-center max-w-xl mx-auto mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-navy-900 text-gold-400 mb-3 shadow-md">
            <Search className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy-950">{t('trackPageTitle')}</h1>
          <p className="text-sm text-slate-500 mt-1">{t('trackPageSub')}</p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2 max-w-lg mx-auto">
          <input
            type="text"
            placeholder={t('trackInputPlaceholder')}
            value={trackingInput}
            onChange={(e) => setTrackingInput(e.target.value)}
            className="flex-1 p-3.5 border-2 border-slate-200 focus:border-gold-500 rounded-2xl outline-none font-bold text-navy-950 bg-slate-50 text-sm uppercase placeholder:normal-case"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3.5 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold rounded-2xl transition shadow-lg shrink-0 text-sm flex items-center gap-2"
          >
            {loading ? <span className="animate-spin">⌛</span> : <Search className="w-4 h-4" />}
            <span>{t('searchBtnText')}</span>
          </button>
        </form>

        <div className="flex items-center justify-center gap-2 mt-3 text-xs text-slate-400">
          <span>أرقام جاهزة للتجربة:</span>
          <button 
            type="button" 
            onClick={() => { setTrackingInput('VS-2026-1001'); fetchTracking('VS-2026-1001'); }} 
            className="text-gold-600 hover:underline font-mono font-bold">
            VS-2026-1001
          </button>
          <span>•</span>
          <button 
            type="button" 
            onClick={() => { setTrackingInput('VS-2026-1002'); fetchTracking('VS-2026-1002'); }} 
            className="text-gold-600 hover:underline font-mono font-bold">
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
          {/* Master Summary Card matching mockup */}
          <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-navy-800 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-navy-800 pb-6">
              <div>
                <span className="text-xs text-gold-400 font-bold tracking-wider uppercase block mb-1">
                  رقم الشحنة المعتمد
                </span>
                <h2 className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white">
                  {shipment.trackingNumber}
                </h2>
                <p className="text-xs text-slate-300 mt-1">العميل: {shipment.clientName}</p>
              </div>

              {/* Status Badge */}
              <div className="bg-gold-500/20 border border-gold-400/40 text-gold-300 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-gold-400 animate-ping"></span>
                <span>المرحلة الحالية: {shipment.currentStatusText}</span>
              </div>
            </div>

            {/* Quick Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-xs sm:text-sm">
              <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                <span className="text-slate-400 block text-[11px]">نوع الشحن</span>
                <strong className="text-white font-bold">{shipment.shippingType}</strong>
              </div>

              <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                <span className="text-slate-400 block text-[11px]">ميناء الوصول</span>
                <strong className="text-gold-400 font-bold">{shipment.destinationPort}</strong>
              </div>

              <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                <span className="text-slate-400 block text-[11px]">رقم الحاوية</span>
                <strong className="text-white font-mono font-bold">{shipment.containerNumber || 'قيد التخصيص'}</strong>
              </div>

              <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                <span className="text-slate-400 block text-[11px]">اسم السفينة والرحلة</span>
                <strong className="text-white font-bold">{shipment.vesselName || 'خط COSCO / Maersk'}</strong>
              </div>
            </div>

            {/* Egyptian Customs ACI Badge */}
            <div className="mt-4 p-3 rounded-2xl bg-navy-900/90 border border-emerald-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="text-slate-300 font-medium">منظومة التسجيل المسبق للشحنات (نافذة ACI):</span>
                <strong className="text-emerald-400 font-mono tracking-wider font-bold">
                  {shipment.acidNumber || '2026-981240182749102'}
                </strong>
              </div>
              <span className="bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-emerald-500/30">
                ✓ معتمد للإفراج الجمركي بمصر
              </span>
            </div>

            {/* Vessel Transit Bar */}
            <div className="mt-6 pt-4 border-t border-navy-800 flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <Anchor className="w-4 h-4 text-gold-400" />
                من: {shipment.supplierCity} (الصين)
              </span>
              <span className="text-gold-400 font-bold">══════ 🚢 ══════</span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-400" />
                إلى: {shipment.destinationPort} (مصر)
              </span>
            </div>
          </div>

          {/* 11-Stage Interactive Timeline (Core Feature from Mockup) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b pb-4 mb-8">
              <div>
                <h3 className="text-lg font-black text-navy-950">مراحل الشحن والتتبع (11 مرحلة)</h3>
                <p className="text-xs text-slate-500">تحديثات حية وموثقة من إدارة العمليات</p>
              </div>
              <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full">
                إنجاز {shipment.currentStageIndex} من 11
              </span>
            </div>

            <div className="relative border-r-2 border-slate-200 mr-4 sm:mr-6 space-y-8 pr-6 sm:pr-8">
              {shipment.stages?.map((stage: any) => {
                const isCompleted = stage.isCompleted;
                const isCurrent = stage.isCurrent;

                return (
                  <div key={stage.id} className="relative group">
                    {/* Circle Node on Timeline */}
                    <div
                      className={`absolute -right-[33px] sm:-right-[41px] top-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-md ${
                        isCurrent
                          ? 'bg-gold-500 text-navy-950 ring-4 ring-gold-200 timeline-step-pulse z-10'
                          : isCompleted
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 text-slate-400 border border-slate-300'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <span>{stage.stageIndex}</span>
                      )}
                    </div>

                    {/* Stage Card */}
                    <div
                      className={`p-4 rounded-2xl border transition-all ${
                        isCurrent
                          ? 'bg-amber-50/70 border-gold-400 shadow-md'
                          : isCompleted
                          ? 'bg-slate-50/80 border-slate-200'
                          : 'bg-white border-dashed border-slate-200 opacity-60'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <div className="flex items-center gap-2">
                          <h4 className={`text-sm sm:text-base font-black ${isCurrent ? 'text-navy-950 font-black' : isCompleted ? 'text-slate-900' : 'text-slate-400'}`}>
                            {lang === 'en' ? (stage.titleEn || stage.titleAr) : lang === 'zh' ? (stage.titleZh || stage.titleAr) : stage.titleAr}
                          </h4>
                          {isCurrent && (
                            <span className="bg-gold-500 text-navy-950 text-[10px] font-black px-2 py-0.5 rounded-full animate-bounce">
                              الوضع الحالي
                            </span>
                          )}
                        </div>

                        {stage.completedAt && (
                          <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {new Date(stage.completedAt).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed mt-1">
                        {stage.description}
                      </p>

                      {stage.location && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-gold-600" />
                          <span>الموقع: {stage.location}</span>
                        </div>
                      )}

                      {stage.notes && (
                        <div className="mt-2 p-2.5 rounded-xl bg-white border border-amber-200 text-xs text-amber-900 font-semibold">
                          📌 ملاحظة العمليات: {stage.notes}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delivery Preference Box (Mockup Screen 7: Pickup from Port vs Deliver to Warehouse) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 space-y-6">
            <div className="border-b pb-4">
              <span className="text-xs text-gold-600 font-bold tracking-wider uppercase block">
                خيارات استلام وتوصيل البضاعة بمصر
              </span>
              <h3 className="text-lg font-black text-navy-950 mt-1">
                نوصل شحنتك لحد باب مخزنك أو استلمها من ساحة الميناء
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Option A: Pickup from Port */}
              <button
                type="button"
                onClick={() => setDeliveryChoice('PORT_PICKUP')}
                className={`p-5 rounded-2xl border-2 text-right transition flex flex-col justify-between ${
                  deliveryChoice === 'PORT_PICKUP'
                    ? 'border-gold-500 bg-gold-50/60 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center mb-3">
                    <Anchor className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-navy-950 text-base">استلام من الميناء</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    استلام الحاوية أو الطرود من ساحة ميناء الوصول بعد إنهاء الإفراج الجمركي مباشرة.
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-600 mt-4 block">✓ بدون تكلفة نقل داخلي إضافية</span>
              </button>

              {/* Option B: Warehouse Delivery */}
              <button
                type="button"
                onClick={() => setDeliveryChoice('WAREHOUSE_DELIVERY')}
                className={`p-5 rounded-2xl border-2 text-right transition flex flex-col justify-between ${
                  deliveryChoice === 'WAREHOUSE_DELIVERY'
                    ? 'border-gold-500 bg-gold-50/60 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-navy-950 flex items-center justify-center mb-3">
                    <Truck className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-navy-950 text-base">توصيل لحد باب مخزنك</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    سيارات نقل وتريلات متخصصة لنقل بضاعتك من الميناء مباشرة لمخزنك في أي محافظة بمصر.
                  </p>
                </div>
                <span className="text-xs font-bold text-amber-700 mt-4 block">⚡ نقل داخلي آمن وسريع</span>
              </button>
            </div>

            {/* Warehouse Address Inputs if Delivery selected */}
            {deliveryChoice === 'WAREHOUSE_DELIVERY' && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 animate-fadeIn">
                <label className="block text-xs font-bold text-slate-700">عنوان المخزن بالتفصيل في مصر</label>
                <input
                  type="text"
                  placeholder="مثال: مدينة العاشر من رمضان - المنطقة الصناعية B4 - مخزن رقم 12"
                  value={warehouseAddress}
                  onChange={(e) => setWarehouseAddress(e.target.value)}
                  className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 bg-white"
                />

                <label className="block text-xs font-bold text-slate-700">رقم هاتف مسؤول استلام المخزن</label>
                <input
                  type="text"
                  placeholder="010XXXXXXXX"
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                  className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 bg-white"
                />

                <button
                  type="button"
                  onClick={handleSaveDelivery}
                  disabled={deliveryUpdating}
                  className="py-2.5 px-5 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition shadow-md"
                >
                  {deliveryUpdating ? 'جاري الحفظ...' : 'حفظ عنوان وتفضيل التوصيل'}
                </button>

                {deliverySuccess && (
                  <span className="text-xs font-bold text-emerald-600 block mr-2">
                    ✓ تم حفظ طلب التوصيل الداخلي بنجاح!
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Shipment Documents & Inspection Photos */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200">
            <h3 className="text-lg font-black text-navy-950 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-gold-500" />
              مستندات الشحنة وصور الفحص
            </h3>

            {shipment.documents && shipment.documents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {shipment.documents.map((doc: any) => (
                  <div
                    key={doc.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between hover:border-gold-500 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center font-bold text-xs">
                        PDF
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-navy-950">{doc.title}</h4>
                        <span className="text-[10px] text-slate-500">{doc.fileSize || 'ملف رقمي'}</span>
                      </div>
                    </div>

                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-white border text-navy-900 hover:bg-gold-50 hover:text-gold-700 transition"
                      title="عرض / تحميل"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">
                لا توجد مستندات مرفوعة بعد لهذه الشحنة. سيتم إضافتها فور صدورها من الجمارك والخط الملاحي.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-slate-500 font-bold">جاري تحميل نظام التتبع...</div>}>
      <TrackContent />
    </Suspense>
  );
}
