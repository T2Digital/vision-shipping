'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Calculator, 
  Ship, 
  CheckCircle2, 
  ArrowLeft, 
  ArrowRight, 
  Building2, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Boxes, 
  Camera, 
  Upload,
  AlertCircle,
  FileCheck,
  Building
} from 'lucide-react';

function QuoteFormContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Form Stepper State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [submittedQuote, setSubmittedQuote] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Customer Details
  const [clientName, setClientName] = useState('أحمد محمد علي');
  const [clientPhone, setClientPhone] = useState('+201012345678');
  const [clientEmail, setClientEmail] = useState('ahmed@trade.com');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Step 2: Supplier in China & Cargo
  const [supplierCity, setSupplierCity] = useState('إيوو (Yiwu)');
  const [supplierName, setSupplierName] = useState('');
  const [supplierContact, setSupplierContact] = useState('');
  const [supplierAddress, setSupplierAddress] = useState('');
  
  const [destinationPort, setDestinationPort] = useState('ميناء الإسكندرية');
  const [shippingType, setShippingType] = useState<'LCL' | 'FCL'>('LCL');
  const [containerType, setContainerType] = useState('40 قدم (40ft)');
  const [containerCount, setContainerCount] = useState(1);
  const [cargoType, setCargoType] = useState('أجهزة وإكسسوارات كهربائية');
  const [grossWeight, setGrossWeight] = useState('2400');
  const [volumeCBM, setVolumeCBM] = useState('15');
  const [packageCount, setPackageCount] = useState('80');
  const [needInspection, setNeedInspection] = useState(true);
  const [needInsurance, setNeedInsurance] = useState(false);
  const [notes, setNotes] = useState('');

  // Uploaded documents state
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; url: string; size: string }[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  useEffect(() => {
    // Check if user is logged in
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
    if (cbmParam) setVolumeCBM(cbmParam);
    if (weightParam) setGrossWeight(weightParam);
    if (packagesParam) setPackageCount(packagesParam);
  }, [searchParams]);

  // Handle actual file upload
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
      } else {
        alert(data.error || 'فشل رفع الملف');
      }
    } catch (err) {
      console.error(err);
      alert('خطأ أثناء رفع الملف');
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
      const ratePerCbm = 135;
      return Math.round(cbm * ratePerCbm + 250 + (needInspection ? 100 : 0));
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
          originCountry: 'الصين',
          supplierCity,
          supplierName,
          supplierContact,
          supplierAddress,
          destinationPort,
          shippingType: shippingType === 'FCL' ? 'FCL (حاوية كاملة)' : 'LCL (شحن جزئي)',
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
        setErrorMsg(data.error || 'حدث خطأ أثناء حفظ الطلب');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6 sm:py-8 pb-28 sm:pb-12">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-navy-900 text-gold-400 mb-3 shadow-lg">
          <Calculator className="w-6 h-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-navy-950">طلب عرض سعر شحن بحري رسمي</h1>
        <p className="text-sm text-slate-500 mt-1">من موانئ ومخازن الصين 🇨🇳 إلى الموانئ المصرية 🇪🇬</p>
      </div>

      {/* Stepper indicator */}
      {step < 3 && (
        <div className="flex items-center justify-between mb-8 max-w-sm mx-auto px-4">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${step >= 1 ? 'bg-gold-500 text-navy-950' : 'bg-slate-200 text-slate-500'}`}>
              1
            </div>
            <span className="text-xs font-semibold text-slate-700">بيانات العميل</span>
          </div>
          <div className={`flex-1 h-1 mx-2 ${step >= 2 ? 'bg-gold-500' : 'bg-slate-200'}`}></div>
          <div className="flex flex-col items-center gap-1">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${step >= 2 ? 'bg-gold-500 text-navy-950' : 'bg-slate-200 text-slate-500'}`}>
              2
            </div>
            <span className="text-xs font-semibold text-slate-700">المورد والبضاعة</span>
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
            بيانات العميل والتواصل بمصر
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                الاسم الكامل أو اسم الشركة <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="أدخل اسمك أو اسم شركتك"
                className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 focus:outline-none bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                رقم الموبايل / واتساب (المصري) <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center border rounded-xl bg-slate-50 overflow-hidden focus-within:border-gold-500">
                <span className="px-3 text-xs font-bold text-slate-500 border-l bg-slate-100 py-3">🇪🇬 +20</span>
                <input
                  type="text"
                  required
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="010XXXXXXXX"
                  className="w-full p-3 font-medium text-slate-800 text-sm bg-transparent outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                البريد الإلكتروني (اختياري لاستلام العروض الرسمية)
              </label>
              <input
                type="email"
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
                  setErrorMsg('يرجى إدخال الاسم ورقم الموبايل للمتابعة');
                  return;
                }
                setErrorMsg('');
                setStep(2);
              }}
              className="w-full py-3.5 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-base rounded-xl transition shadow-lg flex items-center justify-center gap-2"
            >
              <span>التالي: بيانات المورد والبضاعة والشحن</span>
              <ArrowLeft className="w-5 h-5" />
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
              بيانات ومواصفات الشحنة والمورد بالصين
            </h2>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs text-slate-500 hover:text-navy-900 flex items-center gap-1 font-semibold"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              تعديل بيانات العميل
            </button>
          </div>

          {/* Detailed Supplier Information */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="text-xs font-bold text-navy-950 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-gold-600" />
              بيانات المورد والمصنع في الصين (China Supplier)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">اسم المورد / المصنع بالصين</label>
                <input
                  type="text"
                  placeholder="مثال: Yiwu Golden Trade Co."
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs bg-white font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">هاتف المورد أو معرف WeChat</label>
                <input
                  type="text"
                  placeholder="مثال: +86 138XXXX or WeChat ID"
                  value={supplierContact}
                  onChange={(e) => setSupplierContact(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs bg-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">مدينة استلام البضاعة 🇨🇳</label>
                <select
                  value={supplierCity}
                  onChange={(e) => setSupplierCity(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs bg-white"
                >
                  <option value="إيوو (Yiwu)">إيوو (Yiwu) - مستودع فيجن الرئيسي</option>
                  <option value="كوانزو (Guangzhou)">كوانزو (Guangzhou) - مستودع فيجن</option>
                  <option value="شنتشن (Shenzhen)">شنتشن (Shenzhen)</option>
                  <option value="شنغهاي (Shanghai)">شنغهاي (Shanghai)</option>
                  <option value="نينغبو (Ningbo)">نينغبو (Ningbo)</option>
                  <option value="فوشان (Foshan)">فوشان (Foshan)</option>
                  <option value="أخرى">مدينة أخرى بالصين</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">ميناء الوصول في مصر 🇪🇬</label>
                <select
                  value={destinationPort}
                  onChange={(e) => setDestinationPort(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs bg-white"
                >
                  <option value="ميناء الإسكندرية">ميناء الإسكندرية (Alexandria)</option>
                  <option value="ميناء العين السخنة">ميناء العين السخنة (Sokhna)</option>
                  <option value="ميناء بورسعيد">ميناء بورسعيد (Port Said)</option>
                  <option value="ميناء دمياط">ميناء دمياط (Damietta)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Shipping Mode Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">نوع الشحن البحري</label>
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
                📦 شحن جزئي (LCL)
                <span className="block text-[11px] font-normal text-slate-500 mt-0.5">تجميع كراتين بالمتر المكعب</span>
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
                🚢 حاوية كاملة (FCL)
                <span className="block text-[11px] font-normal text-slate-500 mt-0.5">حاويات 20 أو 40 قدم</span>
              </button>
            </div>
          </div>

          {/* FCL Container Options */}
          {shippingType === 'FCL' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-amber-50/50 border border-amber-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">مقاس الحاوية</label>
                <select
                  value={containerType}
                  onChange={(e) => setContainerType(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs bg-white"
                >
                  <option value="20 قدم (20ft)">20 قدم (حمولة ~33 CBM)</option>
                  <option value="40 قدم (40ft)">40 قدم (حمولة ~67 CBM)</option>
                  <option value="40 قدم هاي كيوب (40ft HC)">40 قدم هاي كيوب (حمولة ~76 CBM)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عدد الحاويات</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={containerCount}
                  onChange={(e) => setContainerCount(parseInt(e.target.value) || 1)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs bg-white text-center"
                />
              </div>
            </div>
          )}

          {/* Cargo Details */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                نوع ووصف البضاعة <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={cargoType}
                onChange={(e) => setCargoType(e.target.value)}
                placeholder="مثال: ملابس جاهزة، إكسسوارات هواتف، أدوات مطبخ..."
                className="w-full p-3 border rounded-xl font-medium text-slate-800 text-sm focus:border-gold-500 focus:outline-none bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الحجم (CBM)</label>
                <input
                  type="number"
                  step="0.1"
                  value={volumeCBM}
                  onChange={(e) => setVolumeCBM(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs text-center bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الوزن (كجم)</label>
                <input
                  type="number"
                  value={grossWeight}
                  onChange={(e) => setGrossWeight(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs text-center bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عدد الطرود</label>
                <input
                  type="number"
                  value={packageCount}
                  onChange={(e) => setPackageCount(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-medium text-slate-800 text-xs text-center bg-slate-50"
                />
              </div>
            </div>
          </div>

          {/* File Upload Section (Real Multipart Upload) */}
          <div className="p-4 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-gold-100 text-gold-700 flex items-center justify-center mx-auto">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 block">رفع الفواتير وكشف التعبئة أو صور البضاعة</span>
              <span className="text-[11px] text-slate-400">PDF, JPG, PNG (حد أقصى 15MB)</span>
            </div>

            <label className="inline-block py-2 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs cursor-pointer transition shadow">
              <span>{uploadingFile ? 'جاري الرفع...' : 'اختر ملفاً من هاتفك أو جهازك'}</span>
              <input
                type="file"
                className="hidden"
                disabled={uploadingFile}
                onChange={handleFileUpload}
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              />
            </label>

            {uploadedFiles.length > 0 && (
              <div className="mt-3 space-y-1.5 text-right">
                {uploadedFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-white border text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-navy-950 truncate max-w-[200px]">
                      <FileCheck className="w-4 h-4 text-emerald-500" />
                      {file.name}
                    </span>
                    <span className="text-[10px] text-slate-400">{file.size}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Checkboxes for Extra services */}
          <div className="space-y-2 pt-2 border-t">
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={needInspection}
                onChange={(e) => setNeedInspection(e.target.checked)}
                className="w-4 h-4 text-gold-500 rounded border-slate-300 focus:ring-gold-400"
              />
              <Camera className="w-4 h-4 text-slate-600" />
              <span className="text-xs font-bold text-slate-800">
                أحتاج إلى فحص وتصوير البضاعة في مستودع الصين قبل التعبئة
              </span>
            </label>

            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={needInsurance}
                onChange={(e) => setNeedInsurance(e.target.checked)}
                className="w-4 h-4 text-gold-500 rounded border-slate-300 focus:ring-gold-400"
              />
              <Boxes className="w-4 h-4 text-slate-600" />
              <span className="text-xs font-bold text-slate-800">
                طلب وثيقة تأمين بحري على البضاعة
              </span>
            </label>
          </div>

          {/* Estimated Preview Box */}
          <div className="bg-navy-950 text-white p-4 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block font-semibold">التكلفة التقديرية المبدئية:</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-gold-400">${getEstimatedCost().toLocaleString()}</span>
                <span className="text-xs text-slate-300">USD</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">* يخضع السعر لمراجعة وتأكيد فريق التسعير</p>
            </div>
            <span className="text-xs bg-navy-800 text-gold-400 px-3 py-1 rounded-full border border-navy-700">
              مدة الإبحار: 25 - 32 يوم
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
                جاري إرسال الطلب...
              </span>
            ) : (
              <span>إرسال طلب السعر لاعتماد الإدارة ➔</span>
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
            <h2 className="text-2xl font-black text-navy-950">تم إرسال طلبك بنجاح!</h2>
            <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
              سيتم مراجعة بيانات شحنتك وحساب أفضل أسعار النولون البحري وإرسال عرض السعر النهائي لك خلال ساعات.
            </p>
          </div>

          {/* Reference Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 max-w-sm mx-auto text-center">
            <span className="text-xs text-slate-500 font-semibold block mb-1">رقم مرجع الطلب:</span>
            <span className="text-2xl font-black font-mono text-navy-950 tracking-wider">
              {submittedQuote.requestNumber}
            </span>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-center gap-2">
              <span>الحالة:</span>
              <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">
                قيد المراجعة والتسعير
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-sm mx-auto pt-4">
            <Link
              href="/portal"
              className="py-3 px-6 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm rounded-xl transition shadow-md block text-center"
            >
              متابعة في حسابي
            </Link>
            <Link
              href="/"
              className="py-3 px-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition block text-center"
            >
              العودة للرئيسية
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuotePage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-slate-500 font-bold">جاري تحميل حاسبة الأسعار...</div>}>
      <QuoteFormContent />
    </Suspense>
  );
}
