'use client';

import React, { useState, useEffect, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useToast } from '@/components/ui/ToastProvider';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';
import { ModernQuoteIcon } from '@/components/ui/ModernIcons';
import {
  Calculator,
  Ship,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  User,
  Boxes,
  Camera,
  Upload,
  AlertCircle,
  FileCheck,
  Building,
} from 'lucide-react';

const ContainerLoader3D = dynamic(() => import('@/components/three/ContainerLoader3D'), {
  ssr: false,
});

function QuoteFormContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { tx, lang, isRTL } = useTranslation();
  const ForwardArrow = isRTL ? ArrowLeft : ArrowRight;
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  const DESTINATION_PORTS_BY_COUNTRY: Record<'EG' | 'SA' | 'AE', string[]> = {
    EG:
      lang === 'ar'
        ? ['ميناء الإسكندرية', 'ميناء العين السخنة', 'ميناء بورسعيد', 'ميناء دمياط']
        : ['Alexandria Port', 'Ain Sokhna Port', 'Port Said', 'Damietta Port'],
    SA:
      lang === 'ar'
        ? ['ميناء جدة الإسلامي', 'ميناء الملك عبد العزيز - الدمام']
        : ['Jeddah Islamic Port', 'King Abdulaziz Port - Dammam'],
    AE:
      lang === 'ar'
        ? ['ميناء جبل علي - دبي', 'ميناء خليفة - أبوظبي']
        : ['Jebel Ali Port - Dubai', 'Khalifa Port - Abu Dhabi'],
  };

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [submittedQuote, setSubmittedQuote] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Customer Details (clean empty defaults with placeholders — no accidental dummy submission!)
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Step 2: Supplier in China & Cargo
  const [supplierCity, setSupplierCity] = useState('إيوو (Yiwu)');
  const [supplierName, setSupplierName] = useState('');
  const [supplierContact, setSupplierContact] = useState('');
  const [supplierAddress] = useState('');

  const [destinationCountry, setDestinationCountry] = useState<'EG' | 'SA' | 'AE'>('EG');
  const [destinationPort, setDestinationPort] = useState('ميناء الإسكندرية');
  const [shippingType, setShippingType] = useState<'LCL' | 'FCL'>('LCL');
  const [containerType, setContainerType] = useState('40ft');
  const [containerCount, setContainerCount] = useState(1);
  const [cargoType, setCargoType] = useState('أجهزة وإكسسوارات كهربائية');
  const [grossWeight, setGrossWeight] = useState('1850');
  const [volumeCBM, setVolumeCBM] = useState('11.48');
  const [packageCount, setPackageCount] = useState('85');
  const [calcLength, setCalcLength] = useState('60');
  const [calcWidth, setCalcWidth] = useState('45');
  const [calcHeight, setCalcHeight] = useState('50');
  const [needInspection, setNeedInspection] = useState(true);
  const [needInsurance, setNeedInsurance] = useState(false);
  const [notes] = useState('');

  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; url: string; size: string }[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('vision_user');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        setCurrentUserId(u.id);
        if (u.name) setClientName(u.name);
        if (u.phone) setClientPhone(u.phone);
        if (u.email) setClientEmail(u.email);
      } catch (e) {
        console.error(e);
      }
    }

    const cbmParam = searchParams.get('cbm');
    const weightParam = searchParams.get('weight');
    const packagesParam = searchParams.get('packages');
    const countryParam = (searchParams.get('country') || '').toUpperCase();
    if (cbmParam) setVolumeCBM(cbmParam);
    if (weightParam) setGrossWeight(weightParam);
    if (packagesParam) setPackageCount(packagesParam);
    if (countryParam === 'EG' || countryParam === 'SA' || countryParam === 'AE') {
      setDestinationCountry(countryParam);
      setDestinationPort(DESTINATION_PORTS_BY_COUNTRY[countryParam][0]);
    }
  }, [searchParams]);

  useEffect(() => {
    setDestinationPort(DESTINATION_PORTS_BY_COUNTRY[destinationCountry][0]);
  }, [lang]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingFile(true);
    try {
      const file = files[0];
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setUploadedFiles((prev) => [
          ...prev,
          { name: data.fileName, url: data.fileUrl, size: data.fileSize },
        ]);
        toast(tx('تم إرفاق المستند بنجاح', 'Document uploaded'), data.fileName, 'success');
      } else {
        toast(tx('فشل رفع الملف', 'Upload failed'), data.error || '', 'error');
      }
    } catch {
      toast(tx('خطأ أثناء رفع الملف', 'Connection error during upload'), '', 'error');
    } finally {
      setUploadingFile(false);
    }
  };

  const getEstimatedCost = () => {
    if (shippingType === 'FCL') {
      const base = containerType.includes('20') ? 1800 : containerType.includes('HC') ? 3100 : 2800;
      return base * containerCount + (needInspection ? 150 : 0);
    } else {
      const cbm = parseFloat(volumeCBM) || 1;
      // Unified rate table matching Homepage CBM calculator exactly!
      const ratePerCbm =
        destinationCountry === 'SA' ? 130 : destinationCountry === 'AE' ? 115 : 145;
      return Math.max(95, Math.round(cbm * ratePerCbm));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUserId,
          clientName,
          clientPhone,
          clientEmail,
          originCountry: 'China',
          destinationCountry,
          supplierCity,
          supplierName,
          supplierContact,
          supplierAddress,
          destinationPort,
          shippingType: shippingType === 'FCL' ? 'FCL (Full Container)' : 'LCL (Consolidated)',
          containerType: shippingType === 'FCL' ? containerType : null,
          containerCount: shippingType === 'FCL' ? containerCount : 1,
          packageCount: parseInt(packageCount) || null,
          grossWeight: parseFloat(grossWeight) || null,
          volumeCBM: parseFloat(volumeCBM) || null,
          cargoType,
          needInspection,
          needInsurance,
          documentsJson: uploadedFiles,
          notes,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSubmittedQuote(data.quote);
        setStep(3);
      } else {
        setErrorMsg(data.error || tx('حدث خطأ أثناء حفظ الطلب', 'Failed to submit quote request'));
      }
    } catch (err: any) {
      setErrorMsg(err.message || tx('فشل الاتصال بالخادم', 'Network error'));
    } finally {
      setLoading(false);
    }
  };

  const applyDimensionCalc = (lStr: string, wStr: string, hStr: string, countStr: string) => {
    const l = parseFloat(lStr) || 0;
    const w = parseFloat(wStr) || 0;
    const h = parseFloat(hStr) || 0;
    const c = Math.max(1, parseInt(countStr) || 1);
    const cbm = Math.round(((l / 100) * (w / 100) * (h / 100) * c) * 100) / 100;
    if (cbm > 0) setVolumeCBM(String(cbm));
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 pb-28 sm:pb-12">
      {/* Glossy Liquid-Glass Header */}
      <div className="rim-lit-capsule rounded-3xl p-5 sm:p-7 text-center mb-6 text-white">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gold-400/15 border border-gold-400/40 mb-3 shadow-gold-glow">
          <ModernQuoteIcon className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">
          {tx('حاسبة الـ CBM 3D وطلب عرض سعر شحن بحري رسمي', '3D CBM Calculator & Official Sea Freight Quote', '3D体积计算器与正式海运报价')}
        </h1>
        <p className="text-xs sm:text-sm text-sky-100/90 mt-1.5 inline-flex items-center justify-center gap-1.5 flex-wrap">
          <span>{tx('احسب حجم بضاعتك ثلاثي الأبعاد مباشرة ثم أرسل طلبك الرسمي • من الصين', 'Simulate container loading in 3D & submit your official quote • China', '实时3D模拟装柜并提交正式报价 • 中国')}</span>
          <CountryFlag code="CN" />
          <span>{tx('إلى مصر • السعودية • الإمارات', 'to Egypt • Saudi Arabia • UAE', '至埃及 • 沙特 • 阿联酋')}</span>
        </p>
      </div>

      {/* Unified Split Layout: Live 3D CBM Container Simulator + Official Quote Form */}
      <div className={step < 3 ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'max-w-3xl mx-auto'}>
        {step < 3 && (
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="rim-lit-card rounded-3xl p-4 sm:p-5 space-y-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black text-gold-300 flex items-center gap-1">
                    <Calculator className="w-3.5 h-3.5" />
                    {tx('محاكاة فورية مرتبطة بالطلب', 'Live Simulator Synced to Quote')}
                  </span>
                  <h2 className="text-base sm:text-lg font-black text-white mt-0.5">
                    {tx('احسب الـ CBM وشاهد الحاوية 3D', 'Calculate CBM & 3D Container')}
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-black ltr-num">
                  {parseFloat(volumeCBM) || 0} CBM
                </span>
              </div>

              <ContainerLoader3D
                totalCBM={parseFloat(volumeCBM) || 1}
                cartonCount={parseInt(packageCount) || 1}
                weightKg={parseFloat(grossWeight) || 0}
                preferredContainer={
                  containerType.includes('20') ? '20ft' : containerType.includes('HC') ? '40HC' : '40ft'
                }
              />

              {/* Live Carton Dimensions auto-syncing with the official Quote Form */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-sky-200 mb-1">
                    {tx('الطول (سم)', 'L (cm)')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={calcLength}
                    onChange={(e) => {
                      setCalcLength(e.target.value);
                      applyDimensionCalc(e.target.value, calcWidth, calcHeight, packageCount);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#04122b] border border-sky-400/25 text-white font-mono text-xs text-center outline-none focus:border-gold-400 ltr-num"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-sky-200 mb-1">
                    {tx('العرض (سم)', 'W (cm)')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={calcWidth}
                    onChange={(e) => {
                      setCalcWidth(e.target.value);
                      applyDimensionCalc(calcLength, e.target.value, calcHeight, packageCount);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#04122b] border border-sky-400/25 text-white font-mono text-xs text-center outline-none focus:border-gold-400 ltr-num"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-sky-200 mb-1">
                    {tx('الارتفاع (سم)', 'H (cm)')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={calcHeight}
                    onChange={(e) => {
                      setCalcHeight(e.target.value);
                      applyDimensionCalc(calcLength, calcWidth, e.target.value, packageCount);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#04122b] border border-sky-400/25 text-white font-mono text-xs text-center outline-none focus:border-gold-400 ltr-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-sky-200 mb-1">
                    {tx('عدد الكراتين', 'Cartons')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={packageCount}
                    onChange={(e) => {
                      setPackageCount(e.target.value);
                      applyDimensionCalc(calcLength, calcWidth, calcHeight, e.target.value);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#04122b] border border-sky-400/25 text-white font-mono text-xs text-center outline-none focus:border-gold-400 ltr-num"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-sky-200 mb-1">
                    {tx('الوزن الإجمالي (كجم)', 'Weight (kg)')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={grossWeight}
                    onChange={(e) => setGrossWeight(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#04122b] border border-sky-400/25 text-white font-mono text-xs text-center outline-none focus:border-gold-400 ltr-num"
                  />
                </div>
              </div>

              {/* Live Indicative Cost Summary */}
              <div className="rounded-2xl bg-[#04122b]/90 border border-gold-400/35 px-4 py-3 flex items-center justify-between gap-2">
                <div>
                  <span className="block text-[10px] text-slate-300 font-bold">
                    {tx('النولون البحري الاسترشادي:', 'Est. Sea Freight:')}
                  </span>
                  <span className="text-lg font-black text-emerald-300 font-mono ltr-num">
                    ~${getEstimatedCost().toLocaleString()} USD
                  </span>
                </div>
                <div className="text-end">
                  <span className="block text-[10px] text-slate-300 font-bold">
                    {tx('الحجم المحسوب:', 'Calculated CBM:')}
                  </span>
                  <span className="text-lg font-black text-gold-300 font-mono ltr-num">
                    {parseFloat(volumeCBM) || 0} <span className="text-xs">CBM</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className={step < 3 ? 'lg:col-span-7' : 'w-full'}>

      {/* Stepper indicator */}
      {step < 3 && (
        <div className="rim-lit-capsule rounded-full py-3 px-6 flex items-center justify-between mb-8 max-w-md mx-auto">
          <div className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ltr-num ${
                step >= 1 ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 shadow' : 'bg-white/10 text-slate-300'
              }`}
            >
              1
            </div>
            <span className="text-xs font-bold text-white">
              {tx('بيانات العميل', 'Client Info', '客户信息')}
            </span>
          </div>
          <div className={`flex-1 h-0.5 mx-3 ${step >= 2 ? 'bg-gold-400' : 'bg-white/20'}`}></div>
          <div className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ltr-num ${
                step >= 2 ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 shadow' : 'bg-white/10 text-slate-300'
              }`}
            >
              2
            </div>
            <span className="text-xs font-bold text-white">
              {tx('المورد والبضاعة', 'Cargo & 3D Load', '货物与3D装柜')}
            </span>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1: Customer Details */}
      {step === 1 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 space-y-6">
          <h2 className="text-lg font-bold text-navy-950 border-b pb-3 flex items-center gap-2">
            <User className="w-5 h-5 text-gold-500" />
            {tx('بيانات العميل والتواصل', 'Importer Contact Details', '进口商联系信息')}
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {tx('الاسم الكامل أو اسم الشركة', 'Full Name or Company Name', '姓名或公司名称')}{' '}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder={tx('أدخل اسمك أو اسم شركتك', 'Enter your name or company')}
                className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 focus:outline-none bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {tx('رقم الموبايل / واتساب', 'Mobile / WhatsApp Number', '手机 / WhatsApp 号码')}{' '}
                <span className="text-red-500">*</span>
              </label>
              <div
                dir="ltr"
                className="flex items-center border rounded-xl bg-slate-50 overflow-hidden focus-within:border-gold-500"
              >
                <span className="px-3 text-xs font-bold text-slate-500 border-r bg-slate-100 py-3">📱</span>
                <input
                  type="tel"
                  required
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="+201012345678"
                  className="w-full p-3 font-semibold text-slate-800 text-sm bg-transparent outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {tx(
                  'البريد الإلكتروني (اختياري لاستلام العروض الرسمية)',
                  'Email Address (Optional for PDF Quotations)',
                  '电子邮箱 (选填)'
                )}
              </label>
              <input
                type="email"
                dir="ltr"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="example@domain.com"
                className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 focus:outline-none bg-slate-50"
              />
            </div>
          </div>

          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                if (!clientName || !clientPhone) {
                  setErrorMsg(tx('يرجى إدخال الاسم ورقم الموبايل للمتابعة', 'Please enter name and mobile number'));
                  return;
                }
                setErrorMsg('');
                setStep(2);
              }}
              className="w-full py-3.5 bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 font-black text-base rounded-xl transition shadow-gold-glow flex items-center justify-center gap-2"
            >
              <span>
                {tx('التالي: بيانات المورد والبضاعة والشحن', 'Next: China Supplier & Cargo Specs', '下一步：供应商与货物信息')}
              </span>
              <ForwardArrow className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Supplier, Cargo & Shipping Details */}
      {step === 2 && (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 space-y-6">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-lg font-bold text-navy-950 flex items-center gap-2">
              <Ship className="w-5 h-5 text-gold-500" />
              {tx('بيانات ومواصفات الشحنة والمورد بالصين', 'China Supplier & Cargo Specifications')}
            </h2>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs text-slate-500 hover:text-navy-900 flex items-center gap-1 font-semibold"
            >
              <BackArrow className="w-3.5 h-3.5" />
              {tx('تعديل بيانات العميل', 'Edit Client Info')}
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="text-xs font-bold text-navy-950 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-gold-600" />
              {tx('بيانات المورد والمصنع في الصين', 'China Factory / Supplier Information')}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {tx('اسم المورد / المصنع بالصين', 'Supplier / Factory Name')}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Yiwu Golden Trade Co."
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs bg-white font-medium outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {tx('هاتف المورد أو معرف WeChat', 'Supplier Phone or WeChat ID')}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="+86 138XXXX / WeChat"
                  value={supplierContact}
                  onChange={(e) => setSupplierContact(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs bg-white font-mono outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {tx('مدينة استلام البضاعة 🇨🇳', 'Origin City in China 🇨🇳')}
                </label>
                <select
                  value={supplierCity}
                  onChange={(e) => setSupplierCity(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs bg-white outline-none"
                >
                  <option value="إيوو (Yiwu)">{tx('إيوو (Yiwu) - مستودع فيجن الرئيسي', 'Yiwu (VISION Main Hub)')}</option>
                  <option value="كوانزو (Guangzhou)">{tx('كوانزو (Guangzhou) - مستودع فيجن', 'Guangzhou (VISION Hub)')}</option>
                  <option value="شنتشن (Shenzhen)">{tx('شنتشن (Shenzhen)', 'Shenzhen')}</option>
                  <option value="شنغهاي (Shanghai)">{tx('شنغهاي (Shanghai)', 'Shanghai')}</option>
                  <option value="نينغبو (Ningbo)">{tx('نينغبو (Ningbo)', 'Ningbo')}</option>
                  <option value="فوشان (Foshan)">{tx('فوشان (Foshan)', 'Foshan')}</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {tx('دولة وميناء الوصول الإقليمي', 'Destination Country & Port')}
                </label>
                <div className="flex gap-1.5 mb-1.5">
                  {(
                    [
                      { code: 'EG', label: `🇪🇬 ${tx('مصر', 'Egypt')}` },
                      { code: 'SA', label: `🇸🇦 ${tx('السعودية', 'Saudi')}` },
                      { code: 'AE', label: `🇦🇪 ${tx('الإمارات', 'UAE')}` },
                    ] as const
                  ).map((ct) => (
                    <button
                      key={ct.code}
                      type="button"
                      onClick={() => {
                        setDestinationCountry(ct.code);
                        setDestinationPort(DESTINATION_PORTS_BY_COUNTRY[ct.code][0]);
                      }}
                      className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                        destinationCountry === ct.code
                          ? 'bg-navy-950 text-gold-400 border-navy-950 font-black'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>
                <select
                  value={destinationPort}
                  onChange={(e) => setDestinationPort(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs bg-white outline-none"
                >
                  {DESTINATION_PORTS_BY_COUNTRY[destinationCountry].map((port) => (
                    <option key={port} value={port}>
                      {port}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Shipping Mode Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {tx('نوع الشحن البحري', 'Ocean Freight Mode')}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShippingType('LCL')}
                className={`p-3.5 rounded-xl border text-center font-bold text-sm transition ${
                  shippingType === 'LCL'
                    ? 'border-gold-500 bg-gold-50 text-navy-950 shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                📦 {tx('شحن جزئي (LCL)', 'LCL Consolidation')}
                <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                  {tx('تجميع كراتين بالمتر المكعب', 'Pay per CBM volume')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShippingType('FCL')}
                className={`p-3.5 rounded-xl border text-center font-bold text-sm transition ${
                  shippingType === 'FCL'
                    ? 'border-gold-500 bg-gold-50 text-navy-950 shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                🚢 {tx('حاوية كاملة (FCL)', 'FCL Full Container')}
                <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                  {tx('حاويات 20 أو 40 قدم', 'Dedicated 20ft / 40ft / 40HC')}
                </span>
              </button>
            </div>
          </div>

          {shippingType === 'FCL' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-amber-50/50 border border-amber-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('مقاس الحاوية', 'Container Size')}
                </label>
                <select
                  value={containerType}
                  onChange={(e) => setContainerType(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs bg-white outline-none"
                >
                  <option value="20ft">{tx('20 قدم (حمولة ~28 CBM)', '20ft Standard (~28 CBM)')}</option>
                  <option value="40ft">{tx('40 قدم (حمولة ~58 CBM)', '40ft Standard (~58 CBM)')}</option>
                  <option value="40HC">{tx('40 قدم هاي كيوب (حمولة ~68 CBM)', '40ft High Cube (~68 CBM)')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('عدد الحاويات', 'Number of Containers')}
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={containerCount}
                  onChange={(e) => setContainerCount(parseInt(e.target.value) || 1)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs bg-white text-center ltr-num"
                />
              </div>
            </div>
          )}

          {/* Cargo Details */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {tx('نوع ووصف البضاعة', 'Cargo Commodity & Description')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={cargoType}
                onChange={(e) => setCargoType(e.target.value)}
                placeholder={tx('مثال: إكسسوارات هواتف، معدات، أدوات منزلية...', 'e.g. Electronics, Home Appliances, Garments...')}
                className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 focus:outline-none bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('الحجم (CBM)', 'Volume (CBM)')}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={volumeCBM}
                  onChange={(e) => setVolumeCBM(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-bold text-slate-800 text-xs text-center bg-slate-50 ltr-num"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('الوزن (كجم)', 'Weight (kg)')}
                </label>
                <input
                  type="number"
                  value={grossWeight}
                  onChange={(e) => setGrossWeight(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-bold text-slate-800 text-xs text-center bg-slate-50 ltr-num"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tx('عدد الطرود', 'Packages')}
                </label>
                <input
                  type="number"
                  value={packageCount}
                  onChange={(e) => setPackageCount(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-bold text-slate-800 text-xs text-center bg-slate-50 ltr-num"
                />
              </div>
            </div>

            {/* Live 3D Container Packing Simulation */}
            <ContainerLoader3D
              totalCBM={parseFloat(volumeCBM) || 1}
              cartonCount={parseInt(packageCount) || 10}
              weightKg={parseFloat(grossWeight) || 500}
            />
          </div>

          {/* File Upload Section */}
          <div className="p-4 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-gold-100 text-gold-700 flex items-center justify-center mx-auto">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 block">
                {tx(
                  'رفع الفواتير وكشف التعبئة أو صور البضاعة',
                  'Upload Commercial Invoice, Packing List, or Cargo Photos'
                )}
              </span>
              <span className="text-[11px] text-slate-400 ltr-num">PDF, JPG, PNG (Max 15 MB)</span>
            </div>

            <label className="inline-block py-2 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs cursor-pointer transition shadow">
              <span>
                {uploadingFile
                  ? tx('جاري الرفع...', 'Uploading...')
                  : tx('اختر ملفاً من هاتفك أو جهازك', 'Choose File from Device')}
              </span>
              <input
                type="file"
                className="hidden"
                disabled={uploadingFile}
                onChange={handleFileUpload}
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              />
            </label>

            {uploadedFiles.length > 0 && (
              <div className="mt-3 space-y-1.5 text-start">
                {uploadedFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-white border text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-navy-950 truncate max-w-[220px]">
                      <FileCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      {file.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono ltr-num">{file.size}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Extra Services */}
          <div className="space-y-2 pt-2 border-t">
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={needInspection}
                onChange={(e) => setNeedInspection(e.target.checked)}
                className="w-4 h-4 text-gold-500 rounded border-slate-300 focus:ring-gold-400"
              />
              <Camera className="w-4 h-4 text-slate-600 shrink-0" />
              <span className="text-xs font-bold text-slate-800">
                {tx(
                  'أحتاج إلى فحص وتصوير البضاعة في مستودع الصين قبل التعبئة',
                  'Request Pre-Shipment Quality Inspection & Photos at China Hub'
                )}
              </span>
            </label>

            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={needInsurance}
                onChange={(e) => setNeedInsurance(e.target.checked)}
                className="w-4 h-4 text-gold-500 rounded border-slate-300 focus:ring-gold-400"
              />
              <Boxes className="w-4 h-4 text-slate-600 shrink-0" />
              <span className="text-xs font-bold text-slate-800">
                {tx('طلب وثيقة تأمين بحري على البضاعة', 'Include Comprehensive Marine Cargo Insurance')}
              </span>
            </label>
          </div>

          {/* Estimated Preview Box */}
          <div className="bg-navy-950 text-white p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] text-slate-400 block font-semibold">
                {tx('التكلفة التقديرية المبدئية:', 'Indicative Estimate:')}
              </span>
              <div className="flex items-baseline gap-1 ltr-num">
                <span className="text-2xl font-black text-gold-400">${getEstimatedCost().toLocaleString()}</span>
                <span className="text-xs text-slate-300">USD</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {tx(
                  '* يخضع السعر النهائي لمراجعة واعتماد إدارة التسعير',
                  '* Final binding rate subject to Pricing Desk confirmation'
                )}
              </p>
            </div>
            <span className="text-xs bg-navy-800 text-gold-400 px-3 py-1 rounded-full border border-navy-700">
              {tx('مدة الإبحار: 20 - 30 يوم', 'Transit: 20 - 30 Days')}
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black text-base rounded-xl transition shadow-xl shadow-gold-500/25 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin"></span>
                {tx('جاري إرسال الطلب...', 'Submitting Request...')}
              </span>
            ) : (
              <>
                <span>
                  {tx('إرسال طلب السعر لاعتماد الإدارة', 'Submit Quote Request to Pricing Desk')}
                </span>
                <ForwardArrow className="w-5 h-5" />
              </>
            )}
          </button>
        </form>
      )}

      {/* Step 3: Success Screen */}
      {step === 3 && submittedQuote && (
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-slate-200 text-center space-y-6 animate-scaleIn">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-navy-950">
              {tx('تم إرسال طلبك بنجاح!', 'Quote Request Received!')}
            </h2>
            <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
              {tx(
                'سيتم مراجعة بيانات شحنتك وحساب أفضل أسعار النولون البحري وإرسال عرض السعر النهائي لك خلال ساعات.',
                'Our Pricing Desk is reviewing your cargo specs and will issue your official freight quotation shortly.'
              )}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 max-w-sm mx-auto text-center">
            <span className="text-xs text-slate-500 font-semibold block mb-1">
              {tx('رقم مرجع الطلب:', 'Quote Reference Number:')}
            </span>
            <span className="text-2xl font-black font-mono text-navy-950 tracking-wider ltr-num">
              {submittedQuote.requestNumber}
            </span>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-center gap-2">
              <span>{tx('الحالة:', 'Status:')}</span>
              <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">
                {tx('قيد المراجعة والتسعير', 'Pending Pricing Review')}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-sm mx-auto pt-4">
            <Link
              href="/portal"
              className="py-3 px-6 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm rounded-xl transition shadow-md block text-center"
            >
              {tx('متابعة في بوابة العميل', 'Open Client Portal')}
            </Link>
            <Link
              href="/"
              className="py-3 px-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition block text-center"
            >
              {tx('العودة للرئيسية', 'Back to Home')}
            </Link>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}

export default function QuotePage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-slate-500 font-bold">Loading Freight Calculator...</div>}>
      <QuoteFormContent />
    </Suspense>
  );
}
