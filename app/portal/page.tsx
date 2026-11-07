'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Ship,
  Package,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  ArrowRight,
  ShieldCheck,
  User,
  CreditCard,
  DollarSign,
  Download,
  Calendar,
  Phone,
  Building,
  Lock,
  Printer,
  Upload,
  Check,
  ExternalLink,
  LogOut
} from 'lucide-react';

export default function ClientPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'shipments' | 'quotes' | 'invoices' | 'profile'>('shipments');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Profile Form State
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileWhatsapp, setProfileWhatsapp] = useState('');
  const [profileCompany, setProfileCompany] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);

  // Official Quote PDF Modal State
  const [selectedQuoteForPdf, setSelectedQuoteForPdf] = useState<any>(null);

  // Bank Slip Upload State
  const [uploadShipmentId, setUploadShipmentId] = useState<string | null>(null);
  const [slipUploading, setSlipUploading] = useState(false);
  const [slipSuccessMsg, setSlipSuccessMsg] = useState('');

  const loadData = async (userId: string) => {
    setLoading(true);
    try {
      const [resQuotes, resShipments] = await Promise.all([
        fetch(`/api/quotes?userId=${userId}`),
        fetch(`/api/shipments?userId=${userId}`),
      ]);
      const dataQ = await resQuotes.json();
      const dataS = await resShipments.json();
      if (dataQ.success) setQuotes(dataQ.quotes);
      if (dataS.success) setShipments(dataS.shipments);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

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
      loadData(u.id);
    } catch (e) {
      router.push('/login');
    }
  }, [router]);

  const handleQuoteAction = async (quoteId: string, action: 'ACCEPT_QUOTE' | 'REJECT_QUOTE') => {
    setActionLoading(quoteId);
    try {
      const res = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.success && currentUser) {
        await loadData(currentUser.id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);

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
        setCurrentUser(data.user);
        localStorage.setItem('vision_user', JSON.stringify(data.user));
        setCurrentPassword('');
        setNewPassword('');
        setProfileMsg({ text: 'تم تحديث بيانات الملف الشخصي بنجاح! ✅', type: 'success' });
      } else {
        setProfileMsg({ text: data.error || 'فشل تحديث البيانات', type: 'error' });
      }
    } catch (err: any) {
      setProfileMsg({ text: err.message || 'خطأ في الاتصال', type: 'error' });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleBankSlipUpload = async (shipmentId: string, file: File) => {
    setSlipUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const uploadData = await uploadRes.json();
      if (!uploadData.success) {
        alert(uploadData.error || 'فشل رفع الملف');
        return;
      }

      // Attach slip document to shipment
      const docRes = await fetch(`/api/shipments/${shipmentId}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'إيصال سداد بنكي / تحويل إلكتروني',
          type: 'PAYMENT_RECEIPT',
          fileUrl: uploadData.fileUrl,
        }),
      });

      if (docRes.ok) {
        setSlipSuccessMsg('تم رفع إيصال السداد بنجاح وجاري مراجعته من الإدارة المالية! 💳');
        setUploadShipmentId(null);
        if (currentUser) await loadData(currentUser.id);
      }
    } catch (err) {
      console.error(err);
      alert('حدث خطأ أثناء رفع الإيصال');
    } finally {
      setSlipUploading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('vision_user');
    router.push('/login');
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-6 pb-28 sm:pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-navy-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-gold-400 text-xs font-bold mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>بوابة المستوردين والتجار المعتمدة • VISION SHIPPING</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            أهلاً بك، {currentUser?.name || 'التاجر العزيز'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {currentUser?.company ? `${currentUser.company} • ` : ''}
            {currentUser?.email}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Link
            href="/quote"
            className="flex-1 md:flex-none py-3 px-5 bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black text-xs rounded-xl shadow-lg transition flex items-center justify-center gap-2"
          >
            <Ship className="w-4 h-4" />
            <span>طلب شحنة جديدة ➔</span>
          </Link>
          <button
            onClick={handleLogout}
            className="p-3 bg-navy-800 hover:bg-navy-700 text-slate-300 rounded-xl transition"
            title="تسجيل الخروج"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('shipments')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'shipments'
              ? 'bg-navy-900 text-gold-400 shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Ship className="w-4 h-4" />
          <span>شحناتي الجارية ({shipments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('quotes')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'quotes'
              ? 'bg-navy-900 text-gold-400 shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>عروض الأسعار ({quotes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('invoices')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'invoices'
              ? 'bg-navy-900 text-gold-400 shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>الماليات والدفع</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'profile'
              ? 'bg-navy-900 text-gold-400 shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span>الملف الشخصي والأمان</span>
        </button>
      </div>

      {/* Tab 1: Shipments */}
      {activeTab === 'shipments' && (
        <div className="space-y-4">
          {shipments.length > 0 ? (
            shipments.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-3xl p-6 shadow-md border border-slate-200 hover:border-gold-500/50 transition flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-base text-navy-950 bg-slate-100 px-3 py-1 rounded-xl">
                      {s.trackingNumber}
                    </span>
                    <span className="text-xs font-bold text-gold-600 bg-gold-50 px-2.5 py-0.5 rounded-full border border-gold-200">
                      {s.cargoDescription}
                    </span>
                    {s.acidNumber && (
                      <span className="text-[11px] font-mono font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-lg border border-blue-200">
                        ACID: {s.acidNumber}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400 block text-[10px]">مسار الشحنة</span>
                      <strong>{s.originCity || s.supplierCity} ➔ {s.destinationPort}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">نوع الشحن</span>
                      <strong>{s.shippingType}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">الحجم والوزن</span>
                      <strong>{s.volumeCBM ? `${s.volumeCBM} CBM` : '-'} • {s.grossWeightKg ? `${s.grossWeightKg} كجم` : '-'}</strong>
                    </div>
                  </div>

                  {/* Progress Mini Bar */}
                  <div className="pt-2">
                    <div className="flex justify-between text-[11px] text-slate-500 font-semibold mb-1">
                      <span>مرحلة {s.currentStageIndex} من 11</span>
                      <span>{Math.round((s.currentStageIndex / 11) * 100)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-gold-500 to-amber-500 h-2 rounded-full"
                        style={{ width: `${(s.currentStageIndex / 11) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0 w-full md:w-auto">
                  <Link
                    href={`/track?number=${s.trackingNumber}`}
                    className="py-2.5 px-5 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition text-center shadow-md flex items-center justify-center gap-2"
                  >
                    <Ship className="w-4 h-4" />
                    <span>تتبع الـ 11 مرحلة</span>
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
              <Ship className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-600">لا توجد شحنات جارية لحسابك حتى الآن</p>
              <Link
                href="/quote"
                className="inline-block mt-3 px-4 py-2 bg-navy-900 text-gold-400 font-bold text-xs rounded-xl"
              >
                قدم طلب شحنتك الأولى من الصين ➔
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Quote Requests */}
      {activeTab === 'quotes' && (
        <div className="space-y-4">
          {quotes.length > 0 ? (
            quotes.map((q) => (
              <div
                key={q.id}
                className="bg-white rounded-3xl p-6 shadow-md border border-slate-200 hover:border-gold-500/40 transition space-y-4"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b pb-4">
                  <div>
                    <span className="font-mono font-bold text-sm text-navy-950 block">
                      {q.requestNumber}
                    </span>
                    <span className="text-xs text-slate-500">
                      تاريخ الطلب: {new Date(q.createdAt).toLocaleDateString('ar-EG')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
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
                        ? 'تم قبول العرض وتحويله لشحنة'
                        : q.status === 'QUOTED'
                        ? 'تم إرسال عرض السعر بانتظار موافقتك'
                        : q.status === 'REJECTED'
                        ? 'مرفوض'
                        : 'قيد مراجعة وتجهيز التسعير'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">المسار:</span>
                    <strong className="text-slate-800">{q.supplierCity} ➔ {q.destinationPort}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">النوع:</span>
                    <strong className="text-slate-800">{q.shippingType} {q.containerType || ''}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">البضاعة:</span>
                    <strong className="text-slate-800">{q.cargoType}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">الحجم / الوزن:</span>
                    <strong className="text-slate-800">{q.volumeCBM || '-'} CBM • {q.grossWeight || '-'} كجم</strong>
                  </div>
                </div>

                {/* If Quoted, show detailed pricing offer & PDF export button */}
                {q.status === 'QUOTED' && (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-navy-950 to-navy-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] text-gold-400 font-bold block">عرض السعر الرسمي المعتمد:</span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black text-white">${q.quotedPriceUSD?.toLocaleString()}</span>
                        <span className="text-xs text-slate-300">USD إجمالي</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">
                        {q.quoteNotes || 'يشمل النولون البحري والمصاريف المحلية والتجهيز'} • مدة الرحلة: {q.estimatedTransitDays || '28 يوم'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setSelectedQuoteForPdf(q)}
                        className="py-2.5 px-4 bg-navy-800 hover:bg-navy-700 text-gold-400 border border-gold-500/30 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                      >
                        <Printer className="w-4 h-4" />
                        <span>عرض سعر رسمي PDF</span>
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading === q.id}
                        onClick={() => handleQuoteAction(q.id, 'ACCEPT_QUOTE')}
                        className="flex-1 sm:flex-none py-2.5 px-5 bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black text-xs rounded-xl transition shadow-lg flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>قبول وبدء الشحن</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-600">لا توجد طلبات أسعار سابقة</p>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Invoices & Payments */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-slate-400 font-bold">إجمالي المطالبات</span>
              <div className="text-2xl font-black text-navy-950 mt-1">
                ${shipments.reduce((acc, curr) => acc + (curr.totalCostUSD || 0), 0).toLocaleString()} USD
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-emerald-600 font-bold">المدفوع فعلياً</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">
                ${shipments.reduce((acc, curr) => acc + (curr.paidAmountUSD || 0), 0).toLocaleString()} USD
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-amber-600 font-bold">المتبقي عند الوصول</span>
              <div className="text-2xl font-black text-amber-600 mt-1">
                ${shipments.reduce((acc, curr) => acc + ((curr.totalCostUSD || 0) - (curr.paidAmountUSD || 0)), 0).toLocaleString()} USD
              </div>
            </div>
          </div>

          {slipSuccessMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{slipSuccessMsg}</span>
            </div>
          )}

          <div className="bg-white rounded-3xl p-6 border shadow-sm space-y-4">
            <h3 className="font-bold text-base text-navy-950">سداد رسوم الشحن وإيصالات التحويل البنكي</h3>
            <p className="text-xs text-slate-500">
              يمكنك سداد الدفعة المقدمة أو الرصيد المتبقي عبر التحويل البنكي أو إنستاباي، ثم رفع صورة إشعار التحويل هنا ليتم قيده فوراً.
            </p>

            <div className="space-y-3 pt-2">
              {shipments.map((s) => {
                const remaining = (s.totalCostUSD || 0) - (s.paidAmountUSD || 0);
                return (
                  <div key={s.id} className="p-4 rounded-2xl bg-slate-50 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <span className="font-mono font-bold text-sm text-navy-950 block">{s.trackingNumber}</span>
                      <span className="text-xs text-slate-500">
                        الإجمالي: ${s.totalCostUSD || 0} • المسدد: ${s.paidAmountUSD || 0} •{' '}
                        <strong className={remaining > 0 ? 'text-amber-600' : 'text-emerald-600'}>
                          المتبقي: ${remaining} USD
                        </strong>
                      </span>
                    </div>

                    <div>
                      {remaining > 0 ? (
                        <label className="cursor-pointer py-2 px-4 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition flex items-center gap-2">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{slipUploading ? 'جاري الرفع...' : 'رفع إيصال سداد بنكي'}</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const files = e.target.files;
                              if (files && files[0]) handleBankSlipUpload(s.id, files[0]);
                            }}
                          />
                        </label>
                      ) : (
                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>خالص السداد بالكامل</span>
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

      {/* Tab 4: Profile & Security */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-slate-200 max-w-2xl mx-auto space-y-6">
          <div>
            <h3 className="font-black text-xl text-navy-950">إعدادات الحساب والملف الشخصي</h3>
            <p className="text-xs text-slate-500 mt-1">تعديل بيانات الاتصال وكلمة المرور الخاصة بك</p>
          </div>

          {profileMsg && (
            <div
              className={`p-3.5 rounded-xl text-xs flex items-center gap-2 ${
                profileMsg.type === 'success'
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  : 'bg-red-50 border border-red-200 text-red-700'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{profileMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم الشركة / المؤسسة</label>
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
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف</label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم واتساب للإشعارات</label>
                <input
                  type="tel"
                  value={profileWhatsapp}
                  onChange={(e) => setProfileWhatsapp(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <div className="pt-4 border-t space-y-3">
              <span className="text-xs font-bold text-navy-950 block">تغيير كلمة المرور (اختياري):</span>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">كلمة المرور الحالية</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">كلمة المرور الجديدة</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="6 أحرف على الأقل"
                    className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-semibold text-navy-950 outline-none focus:border-gold-500"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="w-full py-3 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition shadow-md"
            >
              {profileSaving ? 'جاري حفظ التعديلات...' : 'حفظ بيانات الملف الشخصي ➔'}
            </button>
          </form>
        </div>
      )}

      {/* Official Printable Maritime Quotation Modal */}
      {selectedQuoteForPdf && (
        <div className="fixed inset-0 z-50 bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 space-y-6 relative print:p-0 print:border-none print:shadow-none">
            {/* Header with Official Logo */}
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-navy-950 text-gold-400 flex items-center justify-center font-bold">
                  <Ship className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-navy-950">VISION SHIPPING</h2>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                    Maritime Freight Services • China to Egypt
                  </p>
                </div>
              </div>

              <div className="text-left">
                <span className="text-xs font-mono font-bold text-navy-950 block">
                  عرض سعر رسمي: {selectedQuoteForPdf.requestNumber}
                </span>
                <span className="text-[10px] text-slate-400">
                  التاريخ: {new Date().toLocaleDateString('ar-EG')}
                </span>
              </div>
            </div>

            {/* Merchant Details & Route */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px]">العميل / التاجر:</span>
                <strong className="text-navy-950">{currentUser?.name}</strong>
                <span className="block text-slate-500">{currentUser?.company}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">خط السير البحري:</span>
                <strong className="text-navy-950">
                  {selectedQuoteForPdf.supplierCity} ➔ {selectedQuoteForPdf.destinationPort}
                </strong>
                <span className="block text-slate-500">نوع الشحن: {selectedQuoteForPdf.shippingType}</span>
              </div>
            </div>

            {/* Cost Breakdown Table */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-navy-950 block">بيان تكاليف وعناصر النولون البحري:</span>
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-navy-950 text-white">
                    <th className="p-2.5 rounded-r-xl">البند والخدمة</th>
                    <th className="p-2.5">الملاحظات</th>
                    <th className="p-2.5 rounded-l-xl text-left">القيمة (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-2.5 font-bold">نولون الشحن البحري (Ocean Freight)</td>
                    <td className="p-2.5 text-slate-500">{selectedQuoteForPdf.cargoType}</td>
                    <td className="p-2.5 text-left font-mono font-bold">${selectedQuoteForPdf.seaFreightCost || selectedQuoteForPdf.quotedPriceUSD}</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold">المصاريف المحلية بموانئ الصين (Origin Charges)</td>
                    <td className="p-2.5 text-slate-500">استلام ومستودعات إيو/كوانزو</td>
                    <td className="p-2.5 text-left font-mono">${selectedQuoteForPdf.originCharges || 0}</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold">التفريغ والتخليص بالميناء المصري (Destination Charges)</td>
                    <td className="p-2.5 text-slate-500">{selectedQuoteForPdf.destinationPort}</td>
                    <td className="p-2.5 text-left font-mono">${selectedQuoteForPdf.destCharges || 0}</td>
                  </tr>
                  <tr className="bg-gold-50 font-black text-navy-950">
                    <td className="p-3 rounded-r-xl text-sm">الإجمالي المعتمد النهائي</td>
                    <td className="p-3 text-xs text-slate-600">مدة الإبحار المقدرة: {selectedQuoteForPdf.estimatedTransitDays || '28 يوم'}</td>
                    <td className="p-3 rounded-l-xl text-left text-base font-mono text-navy-950">
                      ${selectedQuoteForPdf.quotedPriceUSD?.toLocaleString()} USD
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Terms & Official Seal */}
            <div className="text-[11px] text-slate-500 space-y-1 bg-slate-50 p-3 rounded-xl border">
              <span className="font-bold text-slate-700 block">شروط وأحكام العرض:</span>
              <p>• هذا العرض ساري لمدة 7 أيام عمل من تاريخ إصداره نظراً لتقلبات أسعار النولون البحري العالمي.</p>
              <p>• يشترط إصدار رقم القيد الجمركي المسبق ACID عبر منظومة نافذة قبل تحميل الحاوية بالموانئ الصينية.</p>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setSelectedQuoteForPdf(null)}
                className="py-2.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
              >
                إغلاق
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 px-6 bg-navy-950 hover:bg-navy-900 text-gold-400 font-bold text-xs rounded-xl shadow-lg transition flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة / حفظ كملف PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
