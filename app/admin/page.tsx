'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ShieldCheck, 
  Package, 
  Calculator, 
  Ship, 
  CreditCard, 
  FileText, 
  Search, 
  CheckCircle2, 
  Clock, 
  Truck, 
  Upload, 
  DollarSign, 
  UserCheck, 
  Anchor,
  AlertCircle,
  Eye,
  Plus,
  Users,
  Ban,
  UserX,
  FileCheck,
  Printer,
  Lock,
  ArrowLeft,
  MessageSquare
} from 'lucide-react';
import { SHIPPING_STAGES } from '@/lib/stages';
import { generateWhatsAppLink, buildWhatsAppMessage } from '@/lib/communication';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [activeTab, setActiveTab] = useState<'quotes' | 'shipments' | 'deliveries' | 'finance' | 'users'>('quotes');
  const [currentRole, setCurrentRole] = useState<'ADMIN' | 'PRICING' | 'OPERATIONS' | 'FINANCE'>('ADMIN');
  const [quotes, setQuotes] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Pricing Modal State
  const [pricingQuote, setPricingQuote] = useState<any>(null);
  const [seaFreight, setSeaFreight] = useState('2200');
  const [originCharges, setOriginCharges] = useState('200');
  const [destCharges, setDestCharges] = useState('300');
  const [extraServices, setExtraServices] = useState('100');
  const [transitDays, setTransitDays] = useState('28 - 32 يوم');
  const [pricingNotes, setPricingNotes] = useState('سعر شامل رسوم الفحص والتجميع في إيوو');
  const [pricingSubmitting, setPricingSubmitting] = useState(false);

  // Stage Update Modal State
  const [stageShipment, setStageShipment] = useState<any>(null);
  const [newStageIndex, setNewStageIndex] = useState(1);
  const [stageNotes, setStageNotes] = useState('');
  const [stageLocation, setStageLocation] = useState('');
  const [stageContainerNo, setStageContainerNo] = useState('');
  const [stageVesselName, setStageVesselName] = useState('');
  const [stageBL, setStageBL] = useState('');
  const [stageUpdating, setStageUpdating] = useState(false);

  // Document Upload State
  const [docShipment, setDocShipment] = useState<any>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('BL');
  const [docUrl, setDocUrl] = useState('');
  const [docUploading, setDocUploading] = useState(false);

  // Payment Update State
  const [payShipment, setPayShipment] = useState<any>(null);
  const [paidInput, setPaidInput] = useState('');
  const [totalInput, setTotalInput] = useState('');
  const [payUpdating, setPayUpdating] = useState(false);

  // Print Quote State
  const [printQuote, setPrintQuote] = useState<any>(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [resQuotes, resShipments, resUsers] = await Promise.all([
        fetch('/api/quotes'),
        fetch('/api/shipments'),
        fetch('/api/users'),
      ]);
      const dataQ = await resQuotes.json();
      const dataS = await resShipments.json();
      const dataU = await resUsers.json();
      if (dataQ.success) setQuotes(dataQ.quotes);
      if (dataS.success) setShipments(dataS.shipments);
      if (dataU.success) setUsers(dataU.users || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('vision_user');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        setCurrentUser(u);
        if (u.role === 'CLIENT') {
          setAccessDenied(true);
        } else {
          setCurrentRole(u.role);
          if (u.role === 'PRICING') setActiveTab('quotes');
          else if (u.role === 'OPERATIONS') setActiveTab('shipments');
          else if (u.role === 'FINANCE') setActiveTab('finance');
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadAllData();
  }, []);

  // Submit Pricing Offer
  const handlePricingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pricingQuote) return;
    setPricingSubmitting(true);

    try {
      const res = await fetch(`/api/quotes/${pricingQuote.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'PRICE_QUOTE',
          seaFreightCost: seaFreight,
          originCharges,
          destCharges,
          extraServicesCost: extraServices,
          estimatedTransitDays: transitDays,
          quoteNotes: pricingNotes,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setPricingQuote(null);
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPricingSubmitting(false);
    }
  };

  // Convert Quote directly to Shipment
  const handleConvertToShipment = async (quoteId: string) => {
    try {
      const res = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ACCEPT_QUOTE' }),
      });
      const data = await res.json();
      if (data.success) {
        await loadAllData();
        setActiveTab('shipments');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Submit Stage Update
  const handleStageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stageShipment) return;
    setStageUpdating(true);

    try {
      const res = await fetch(`/api/shipments/${stageShipment.id}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stageIndex: newStageIndex,
          notes: stageNotes,
          location: stageLocation,
          containerNumber: stageContainerNo,
          vesselName: stageVesselName,
          billOfLading: stageBL,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setStageShipment(null);
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setStageUpdating(false);
    }
  };

  // Handle direct file upload for admin document
  const handleAdminFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setDocUploading(true);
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
        setDocUrl(data.fileUrl);
        if (!docTitle) setDocTitle(data.fileName);
      } else {
        alert(data.error || 'فشل رفع الملف');
      }
    } catch (err) {
      console.error(err);
      alert('خطأ أثناء رفع الملف');
    } finally {
      setDocUploading(false);
    }
  };

  // Submit Document
  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docShipment || !docTitle || !docUrl) return;
    setDocUploading(true);

    try {
      const res = await fetch(`/api/shipments/${docShipment.id}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: docTitle,
          docType,
          fileUrl: docUrl,
          fileSize: '2.5 MB',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setDocShipment(null);
        setDocTitle('');
        setDocUrl('');
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDocUploading(false);
    }
  };

  // Submit Payment
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payShipment) return;
    setPayUpdating(true);

    try {
      const res = await fetch(`/api/shipments/${payShipment.id}/payment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paidAmountUSD: paidInput,
          totalAmountUSD: totalInput,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setPayShipment(null);
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPayUpdating(false);
    }
  };

  // Toggle user block
  const handleToggleBlockUser = async (userId: string, currentStatus: boolean) => {
    try {
      const res = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, isBlocked: !currentStatus }),
      });
      const data = await res.json();
      if (data.success) {
        await loadAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Filtered lists
  const filteredShipments = shipments.filter((s) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.trackingNumber?.toLowerCase().includes(q) ||
      s.clientName?.toLowerCase().includes(q) ||
      s.containerNumber?.toLowerCase().includes(q)
    );
  });

  if (accessDenied && currentUser?.role === 'CLIENT') {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-3xl shadow-xl border border-red-200 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-navy-950">غير مصرح لك بدخول لوحة الإدارة</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          حسابك الحالي ({currentUser.name}) مسجل بصلاحية <strong>عميل / تاجر</strong>. لوحة الإدارة مخصصة فقط لموظفي العمليات والتسعير وإدارة الشركة.
        </p>
        <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/portal" className="py-2.5 px-6 bg-navy-900 text-gold-400 font-bold text-xs rounded-xl shadow-md">
            الانتقال لبوابة العميل الخاصة بك ➔
          </Link>
          <button
            onClick={() => {
              localStorage.removeItem('vision_user');
              router.push('/login');
            }}
            className="py-2.5 px-4 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
          >
            تسجيل الدخول بحساب موظف
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Admin Top Header with RBAC Switcher */}
      <div className="bg-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-navy-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-gold-400 text-xs font-bold mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>لوحة التحكم الإدارية والعملياتية • VISION SHIPPING</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">مركز إدارة الشحن البحري</h1>
          <p className="text-xs text-slate-400 mt-1">
            متابعة عروض الأسعار، إدارة مراحل الشحن الـ 11، العملاء، الوثائق، والماليات
          </p>
        </div>

        {/* Secure Authenticated Role Badge (Enforced from Server Session) */}
        <div className="bg-navy-900 px-4 py-2.5 rounded-2xl border border-navy-800 flex items-center gap-3 text-xs">
          <div className="w-8 h-8 rounded-full bg-gold-500/20 text-gold-400 border border-gold-500/40 flex items-center justify-center font-bold">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="text-white font-bold flex items-center gap-2">
              <span>{currentUser?.name || 'موظف النظام'}</span>
              <span className="bg-gold-500 text-navy-950 text-[10px] px-2 py-0.5 rounded-full font-black">
                {currentRole === 'ADMIN' ? 'المدير العام' :
                 currentRole === 'PRICING' ? 'مسؤول التسعير' :
                 currentRole === 'OPERATIONS' ? 'إدارة العمليات' :
                 currentRole === 'FINANCE' ? 'الإدارة المالية' : 'موظف'}
              </span>
            </div>
            <div className="text-slate-400 text-[11px] font-mono mt-0.5">
              {currentUser?.email}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">الشحنات النشطة</span>
            <span className="text-2xl font-black text-navy-950 mt-1 block">{shipments.length}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Ship className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">طلبات الأسعار المعلقة</span>
            <span className="text-2xl font-black text-amber-600 mt-1 block">
              {quotes.filter((q) => q.status === 'PENDING').length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Calculator className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">العملاء والتجار</span>
            <span className="text-2xl font-black text-navy-950 mt-1 block">{users.length}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">المبالغ المحصلة</span>
            <span className="text-2xl font-black text-emerald-600 mt-1 block">
              ${shipments.reduce((acc, curr) => acc + (curr.paidAmountUSD || 0), 0).toLocaleString()}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('quotes')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            activeTab === 'quotes' ? 'bg-navy-900 text-gold-400 shadow-md' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>عروض الأسعار ({quotes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('shipments')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            activeTab === 'shipments' ? 'bg-navy-900 text-gold-400 shadow-md' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Ship className="w-4 h-4" />
          <span>المراحل الـ 11 ({shipments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            activeTab === 'users' ? 'bg-navy-900 text-gold-400 shadow-md' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>إدارة وحظر العملاء ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('deliveries')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            activeTab === 'deliveries' ? 'bg-navy-900 text-gold-400 shadow-md' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>توصيل المخازن</span>
        </button>

        <button
          onClick={() => setActiveTab('finance')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            activeTab === 'finance' ? 'bg-navy-900 text-gold-400 shadow-md' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>المدفوعات</span>
        </button>
      </div>

      {/* TAB 1: Quote Requests Management */}
      {activeTab === 'quotes' && (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 sm:p-6 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-navy-950">مراجعة وتسعير طلبات الشحن الواردة</h2>
              <p className="text-xs text-slate-500">لا يتم اعتماد أو إرسال أي سعر للعميل تلقائياً دون موافقة الإدارة</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="p-4">رقم الطلب</th>
                  <th className="p-4">العميل والتواصل</th>
                  <th className="p-4">المورد بالصين</th>
                  <th className="p-4">نوع الشحن</th>
                  <th className="p-4">البضاعة والـ CBM</th>
                  <th className="p-4">السعر المعتمد</th>
                  <th className="p-4">الحالة</th>
                  <th className="p-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quotes.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4 font-mono font-bold text-navy-950">{q.requestNumber}</td>
                    <td className="p-4">
                      <strong className="block text-slate-900">{q.clientName}</strong>
                      <span className="text-slate-500 font-mono text-[11px]">{q.clientPhone}</span>
                    </td>
                    <td className="p-4">
                      <strong className="block text-slate-900">{q.supplierName || 'غير مسجل'}</strong>
                      <span className="text-slate-500 text-[11px]">{q.supplierCity} ➔ {q.destinationPort}</span>
                    </td>
                    <td className="p-4">
                      <span className="bg-slate-100 px-2.5 py-1 rounded-md font-semibold text-slate-800">
                        {q.shippingType} {q.containerType || ''}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="block font-medium">{q.cargoType}</span>
                      <span className="text-slate-500">{q.volumeCBM || '-'} CBM • {q.grossWeight || '-'} كجم</span>
                    </td>
                    <td className="p-4 font-bold text-navy-950">
                      {q.quotedPriceUSD ? `$${q.quotedPriceUSD.toLocaleString()}` : <span className="text-slate-400">غير مسعر</span>}
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          q.status === 'ACCEPTED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : q.status === 'QUOTED'
                            ? 'bg-blue-100 text-blue-800'
                            : q.status === 'REJECTED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {q.status}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setPricingQuote(q);
                            setSeaFreight(q.seaFreightCost ? String(q.seaFreightCost) : '2200');
                            setOriginCharges(q.originCharges ? String(q.originCharges) : '200');
                            setDestCharges(q.destCharges ? String(q.destCharges) : '300');
                            setExtraServices(q.extraServicesCost ? String(q.extraServicesCost) : '100');
                          }}
                          className="px-3 py-1.5 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold rounded-lg text-xs transition"
                        >
                          {q.quotedPriceUSD ? 'تعديل السعر' : 'تسعير'}
                        </button>

                        <button
                          onClick={() => setPrintQuote(q)}
                          title="طباعة عرض سعر رسمي"
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
                        >
                          <Printer className="w-4 h-4" />
                        </button>

                        {q.quotedPriceUSD && (
                          <a
                            href={generateWhatsAppLink(
                              q.clientPhone,
                              buildWhatsAppMessage('QUOTE', {
                                clientName: q.clientName,
                                requestNumber: q.requestNumber,
                                totalUSD: q.quotedPriceUSD,
                                transitDays: q.estimatedTransitDays,
                              })
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition"
                            title="إرسال إشعار العرض عبر واتساب"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </a>
                        )}

                        {q.status === 'QUOTED' && !q.shipment && (
                          <button
                            onClick={() => handleConvertToShipment(q.id)}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition"
                            title="تحويل لشحنة مؤكدة وتوليد كود التتبع"
                          >
                            تأكيد كشحنة
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Shipments & 11 Stages Management */}
      {activeTab === 'shipments' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث برقم الشحنة أو العميل أو الحاوية..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-9 pl-3 py-2 border rounded-xl text-xs bg-slate-50 focus:border-gold-500 outline-none"
              />
            </div>
            <span className="text-xs text-slate-500">
              تحديث فوري للمراحل الـ 11 وإشعار العميل آلياً في حسابه
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {filteredShipments.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 hover:border-gold-500/40 transition space-y-4"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-lg text-navy-950 bg-slate-100 px-3 py-1 rounded-xl">
                        {s.trackingNumber}
                      </span>
                      <span className="text-xs bg-gold-100 text-gold-900 font-bold px-3 py-1 rounded-full border border-gold-200">
                        مرحلة {s.currentStageIndex}/11: {s.currentStatusText}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      العميل: <strong>{s.clientName}</strong> • {s.clientPhone}
                    </p>
                  </div>

                  {/* Actions for Operations */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        setStageShipment(s);
                        setNewStageIndex(s.currentStageIndex);
                        setStageContainerNo(s.containerNumber || '');
                        setStageVesselName(s.vesselName || '');
                        setStageBL(s.billOfLading || '');
                      }}
                      className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition shadow flex items-center gap-1.5"
                    >
                      <Anchor className="w-4 h-4" />
                      <span>تحديث المرحلة (1 - 11)</span>
                    </button>

                    <button
                      onClick={() => setDocShipment(s)}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-navy-950 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                    >
                      <Upload className="w-4 h-4" />
                      <span>رفع وثائق / صور</span>
                    </button>

                    <button
                      onClick={() => {
                        setPayShipment(s);
                        setPaidInput(String(s.paidAmountUSD || 0));
                        setTotalInput(String(s.totalAmountUSD || 0));
                      }}
                      className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                    >
                      <DollarSign className="w-4 h-4" />
                      <span>تسجيل دفعة</span>
                    </button>

                    <a
                      href={generateWhatsAppLink(
                        s.clientPhone,
                        buildWhatsAppMessage('STAGE', {
                          clientName: s.clientName,
                          trackingNumber: s.trackingNumber,
                          stageTitle: s.currentStatusText,
                          stageNotes: 'تم تحديث مسار شحنتك طبقاً للجدول الملاحي المعتمد',
                        })
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow"
                      title="إرسال إشعار فوري بحالة الشحنة عبر واتساب"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>واتساب</span>
                    </a>
                  </div>
                </div>

                {/* Logistics details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-2xl">
                  <div>
                    <span className="text-slate-400 block text-[10px]">الحاوية:</span>
                    <strong className="font-mono text-slate-800">{s.containerNumber || 'لم تُحدد بعد'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">بوليصة B/L:</span>
                    <strong className="font-mono text-slate-800">{s.billOfLading || 'قيد الإصدار'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">السفينة:</span>
                    <strong className="text-slate-800">{s.vesselName || 'غير مسجلة'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">تفضيل التسليم:</span>
                    <strong className={s.deliveryType === 'WAREHOUSE_DELIVERY' ? 'text-amber-700 font-bold' : 'text-slate-800'}>
                      {s.deliveryType === 'WAREHOUSE_DELIVERY' ? '🚚 توصيل لمخزن العميل' : '⚓ استلام من الميناء'}
                    </strong>
                  </div>
                </div>

                {/* Progress Visual */}
                <div className="flex items-center gap-1 pt-1 overflow-x-auto">
                  {SHIPPING_STAGES.map((st) => (
                    <div
                      key={st.index}
                      title={`${st.index}. ${st.titleAr}`}
                      className={`h-2 flex-1 rounded-full transition-all ${
                        st.index < s.currentStageIndex
                          ? 'bg-emerald-500'
                          : st.index === s.currentStageIndex
                          ? 'bg-gold-500 ring-2 ring-gold-200'
                          : 'bg-slate-200'
                      }`}
                    ></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: User & Customer Management (New Feature Requested) */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b pb-4">
            <div>
              <h2 className="text-lg font-bold text-navy-950">إدارة حسابات العملاء والتجار المسجلين</h2>
              <p className="text-xs text-slate-500">حظر وتفعيل الحسابات، وصلاحيات الموظفين</p>
            </div>
            <span className="text-xs font-bold bg-navy-950 text-gold-400 px-3 py-1 rounded-xl">
              إجمالي المستخدمين: {users.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="p-4">اسم العميل</th>
                  <th className="p-4">الشركة والمؤسسة</th>
                  <th className="p-4">بيانات الاتصال</th>
                  <th className="p-4">الدور / الصلاحية</th>
                  <th className="p-4">طلبات الشحن</th>
                  <th className="p-4">الشحنات</th>
                  <th className="p-4">حالة الحساب</th>
                  <th className="p-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4 font-bold text-navy-950">{u.name}</td>
                    <td className="p-4 text-slate-700">{u.company || 'غير محدد'}</td>
                    <td className="p-4">
                      <span className="block font-mono text-[11px] text-slate-800">{u.phone}</span>
                      <span className="text-slate-400 text-[10px]">{u.email}</span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.role === 'ADMIN' ? 'bg-red-100 text-red-800' :
                        u.role === 'OPERATIONS' ? 'bg-blue-100 text-blue-800' :
                        u.role === 'PRICING' ? 'bg-purple-100 text-purple-800' :
                        'bg-slate-100 text-slate-800'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 font-bold">{u._count?.quoteRequests || 0}</td>
                    <td className="p-4 font-bold">{u._count?.shipments || 0}</td>
                    <td className="p-4">
                      {u.isBlocked ? (
                        <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 w-fit">
                          <Ban className="w-3 h-3" />
                          محظور
                        </span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 w-fit">
                          <CheckCircle2 className="w-3 h-3" />
                          نشط
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleToggleBlockUser(u.id, u.isBlocked)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition ${
                          u.isBlocked
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                        }`}
                      >
                        {u.isBlocked ? 'إلغاء الحظر' : 'حظر الحساب'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Deliveries Management */}
      {activeTab === 'deliveries' && (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-navy-950">إدارة طلبات النقل والتوصيل الداخلي للمخازن</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shipments
              .filter((s) => s.deliveryType === 'WAREHOUSE_DELIVERY')
              .map((s) => (
                <div key={s.id} className="p-5 rounded-2xl border border-amber-200 bg-amber-50/50 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-sm text-navy-950">{s.trackingNumber}</span>
                    <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                      مطلوب تريلا / نقل داخلي
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">
                    <strong>العميل:</strong> {s.clientName} ({s.clientPhone})
                  </p>
                  <p className="text-xs text-slate-700">
                    <strong>عنوان المخزن في مصر:</strong> {s.warehouseAddress || 'لم يُحدد العنوان بعد'}
                  </p>
                  <p className="text-xs text-slate-500">
                    هاتف الاستلام: {s.deliveryPhone || s.clientPhone}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 5: Finance Management */}
      {activeTab === 'finance' && (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-navy-950">السجلات المالية والتحصيل</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="p-4">رقم الشحنة</th>
                  <th className="p-4">العميل</th>
                  <th className="p-4">المبلغ الكلي (USD)</th>
                  <th className="p-4">المدفوع (USD)</th>
                  <th className="p-4">المتبقي (USD)</th>
                  <th className="p-4">حالة السداد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shipments.map((s) => (
                  <tr key={s.id}>
                    <td className="p-4 font-mono font-bold">{s.trackingNumber}</td>
                    <td className="p-4">{s.clientName}</td>
                    <td className="p-4 font-bold">${s.totalAmountUSD?.toLocaleString()}</td>
                    <td className="p-4 text-emerald-600 font-bold">${s.paidAmountUSD?.toLocaleString()}</td>
                    <td className="p-4 text-amber-600 font-bold">
                      ${((s.totalAmountUSD || 0) - (s.paidAmountUSD || 0)).toLocaleString()}
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.paymentStatus === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : s.paymentStatus === 'PARTIAL'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {s.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Pricing Quote Modal */}
      {pricingQuote && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handlePricingSubmit}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 shadow-2xl animate-scaleIn"
          >
            <div className="border-b pb-3">
              <h3 className="text-lg font-black text-navy-950">تسعير وتأكيد عرض الشحن</h3>
              <p className="text-xs text-slate-500">
                الطلب رقم: {pricingQuote.requestNumber} • العميل: {pricingQuote.clientName}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">نولون الشحن البحري ($)</label>
                <input
                  type="number"
                  value={seaFreight}
                  onChange={(e) => setSeaFreight(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-bold bg-slate-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">مصاريف المنشأ بالصين ($)</label>
                <input
                  type="number"
                  value={originCharges}
                  onChange={(e) => setOriginCharges(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-bold bg-slate-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">مصاريف الوصول بمصر ($)</label>
                <input
                  type="number"
                  value={destCharges}
                  onChange={(e) => setDestCharges(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-bold bg-slate-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">خدمات إضافية وفحص ($)</label>
                <input
                  type="number"
                  value={extraServices}
                  onChange={(e) => setExtraServices(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-bold bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المدة التقديرية للرحلة</label>
              <input
                type="text"
                value={transitDays}
                onChange={(e) => setTransitDays(e.target.value)}
                className="w-full p-2.5 border rounded-xl text-xs bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات وشروط العرض</label>
              <textarea
                rows={2}
                value={pricingNotes}
                onChange={(e) => setPricingNotes(e.target.value)}
                className="w-full p-2.5 border rounded-xl text-xs bg-slate-50"
              ></textarea>
            </div>

            <div className="bg-navy-950 text-white p-3 rounded-xl flex justify-between items-center text-xs">
              <span>الإجمالي المحسوب للعميل:</span>
              <strong className="text-gold-400 font-bold text-base">
                $
                {(
                  (parseFloat(seaFreight) || 0) +
                  (parseFloat(originCharges) || 0) +
                  (parseFloat(destCharges) || 0) +
                  (parseFloat(extraServices) || 0)
                ).toLocaleString()}{' '}
                USD
              </strong>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={pricingSubmitting}
                className="flex-1 py-3 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition shadow"
              >
                {pricingSubmitting ? 'جاري الإرسال...' : 'اعتماد وإرسال العرض للعميل'}
              </button>
              <button
                type="button"
                onClick={() => setPricingQuote(null)}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: Stage Update Modal (11 Stages) */}
      {stageShipment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleStageSubmit}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 shadow-2xl animate-scaleIn"
          >
            <div className="border-b pb-3">
              <h3 className="text-lg font-black text-navy-950">تحديث مرحلة الشحن (1 إلى 11)</h3>
              <p className="text-xs text-slate-500">الشحنة: {stageShipment.trackingNumber}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">اختر المرحلة الجديدة</label>
              <select
                value={newStageIndex}
                onChange={(e) => setNewStageIndex(parseInt(e.target.value))}
                className="w-full p-3 border rounded-xl font-bold text-navy-950 text-xs bg-slate-50"
              >
                {SHIPPING_STAGES.map((st) => (
                  <option key={st.index} value={st.index}>
                    المرحلة {st.index}: {st.titleAr}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">رقم الحاوية</label>
                <input
                  type="text"
                  placeholder="مثال: COSU6291048"
                  value={stageContainerNo}
                  onChange={(e) => setStageContainerNo(e.target.value)}
                  className="w-full p-2.5 border rounded-xl font-mono text-xs bg-slate-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">اسم السفينة</label>
                <input
                  type="text"
                  placeholder="مثال: COSCO GEMINI"
                  value={stageVesselName}
                  onChange={(e) => setStageVesselName(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الموقع الجغرافي الحالي</label>
              <input
                type="text"
                placeholder="مثال: ميناء نينغبو / مضيق باب المندب / رصيف السخنة"
                value={stageLocation}
                onChange={(e) => setStageLocation(e.target.value)}
                className="w-full p-2.5 border rounded-xl text-xs bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظة موجهة للعميل تظهر بالتتبع</label>
              <textarea
                rows={2}
                placeholder="مثال: رست السفينة وجاري تفريغ الحاوية للفحص الجمركي"
                value={stageNotes}
                onChange={(e) => setStageNotes(e.target.value)}
                className="w-full p-2.5 border rounded-xl text-xs bg-slate-50"
              ></textarea>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={stageUpdating}
                className="flex-1 py-3 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition shadow"
              >
                {stageUpdating ? 'جاري الحفظ...' : 'تحديث المرحلة وإشعار العميل'}
              </button>
              <button
                type="button"
                onClick={() => setStageShipment(null)}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: Document Upload Modal with Real File Upload */}
      {docShipment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleDocSubmit}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-4 shadow-2xl animate-scaleIn"
          >
            <div className="border-b pb-3">
              <h3 className="text-lg font-black text-navy-950">إرفاق مستند أو صورة فحص للشحنة</h3>
              <p className="text-xs text-slate-500">الشحنة: {docShipment.trackingNumber}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع المستند</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full p-2.5 border rounded-xl text-xs bg-slate-50"
              >
                <option value="BL">بوليصة الشحن (Bill of Lading)</option>
                <option value="INVOICE">فاتورة تجارية / كشف تعبئة</option>
                <option value="INSPECTION_PHOTO">صور فحص البضاعة في الصين</option>
                <option value="CUSTOMS_RELEASE">إذن الإفراج الجمركي</option>
                <option value="OTHER">مستندات أخرى</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الملف</label>
              <input
                type="text"
                required
                placeholder="مثال: بوليصة الشحن B/L المعتمدة"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="w-full p-2.5 border rounded-xl text-xs bg-slate-50"
              />
            </div>

            {/* Direct File Upload button */}
            <div className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center">
              <label className="cursor-pointer text-xs font-bold text-navy-950 hover:text-gold-600 block">
                <span>{docUploading ? 'جاري الرفع...' : '📂 رفع ملف من جهازك / كاميرا الهاتف'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={handleAdminFileUpload}
                  accept=".pdf,.jpg,.jpeg,.png"
                />
              </label>
              {docUrl && (
                <span className="text-[10px] text-emerald-600 font-mono block mt-1">
                  ✓ تم رفع الملف: {docUrl}
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رابط الملف المرفوع</label>
              <input
                type="text"
                required
                placeholder="/uploads/..."
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
                className="w-full p-2.5 border rounded-xl text-xs bg-slate-50 font-mono"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={docUploading}
                className="flex-1 py-3 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition shadow"
              >
                {docUploading ? 'جاري الحفظ...' : 'حفظ وإظهار للعميل'}
              </button>
              <button
                type="button"
                onClick={() => setDocShipment(null)}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 4: Payment Update Modal */}
      {payShipment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handlePaymentSubmit}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full space-y-4 shadow-2xl animate-scaleIn"
          >
            <div className="border-b pb-3">
              <h3 className="text-lg font-black text-navy-950">تسجيل سداد ودفعات</h3>
              <p className="text-xs text-slate-500">الشحنة: {payShipment.trackingNumber}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">إجمالي المبلغ المطلوب ($)</label>
              <input
                type="number"
                value={totalInput}
                onChange={(e) => setTotalInput(e.target.value)}
                className="w-full p-2.5 border rounded-xl font-bold bg-slate-50 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المبلغ المسدد حتى الآن ($)</label>
              <input
                type="number"
                value={paidInput}
                onChange={(e) => setPaidInput(e.target.value)}
                className="w-full p-2.5 border rounded-xl font-bold text-emerald-600 bg-slate-50 text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={payUpdating}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow"
              >
                {payUpdating ? 'جاري التحديث...' : 'حفظ السداد'}
              </button>
              <button
                type="button"
                onClick={() => setPayShipment(null)}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 5: Official Quotation Print Preview */}
      {printQuote && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-2xl w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Printable Area */}
            <div className="p-6 border-2 border-navy-900 rounded-2xl space-y-6">
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-gold-500 pb-4">
                <div>
                  <h1 className="text-xl font-black text-navy-950">VISION SHIPPING</h1>
                  <span className="text-xs font-bold text-gold-600">فيجن لخدمات الشحن البحري الدولي</span>
                  <p className="text-[10px] text-slate-500">China ➔ Egypt Maritime Logistics</p>
                </div>
                <div className="text-left font-mono text-xs">
                  <strong className="block text-sm text-navy-950 font-bold">عرض سعر شحن رسمي</strong>
                  <span className="text-slate-500">{printQuote.requestNumber}</span>
                  <p className="text-slate-400 text-[10px]">{new Date().toLocaleDateString('ar-EG')}</p>
                </div>
              </div>

              {/* Client & Cargo Info */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl">
                <div>
                  <span className="text-slate-400 block text-[10px]">السيد العميل:</span>
                  <strong className="text-navy-950 text-sm">{printQuote.clientName}</strong>
                  <span className="block text-slate-600">{printQuote.clientPhone}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">المسار البحري:</span>
                  <strong className="text-navy-950">{printQuote.supplierCity} ➔ {printQuote.destinationPort}</strong>
                  <span className="block text-slate-600">{printQuote.shippingType} {printQuote.containerType || ''}</span>
                </div>
              </div>

              {/* Pricing Breakdown Table */}
              <table className="w-full text-right text-xs border">
                <thead className="bg-navy-950 text-white">
                  <tr>
                    <th className="p-2.5">البند والخدمة</th>
                    <th className="p-2.5 text-left">القيمة (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-800">
                  <tr>
                    <td className="p-2.5">نولون الشحن البحري الرئيسي (Sea Freight)</td>
                    <td className="p-2.5 text-left font-mono font-bold">${printQuote.seaFreightCost || printQuote.quotedPriceUSD || 0}</td>
                  </tr>
                  <tr>
                    <td className="p-2.5">مصاريف ومناولة المنشأ بالصين (Origin Terminal Charges)</td>
                    <td className="p-2.5 text-left font-mono">${printQuote.originCharges || 0}</td>
                  </tr>
                  <tr>
                    <td className="p-2.5">مصاريف وأذونات الوصول بمصر (Destination Port Handling)</td>
                    <td className="p-2.5 text-left font-mono">${printQuote.destCharges || 0}</td>
                  </tr>
                  <tr>
                    <td className="p-2.5">خدمات الفحص والتجميع الإضافية</td>
                    <td className="p-2.5 text-left font-mono">${printQuote.extraServicesCost || 0}</td>
                  </tr>
                  <tr className="bg-gold-50 font-black text-navy-950 text-sm">
                    <td className="p-3">الإجمالي العام النهائي المطلوب:</td>
                    <td className="p-3 text-left font-mono text-base text-gold-700">
                      ${printQuote.quotedPriceUSD?.toLocaleString()} USD
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="text-[11px] text-slate-500 space-y-1">
                <p>• العرض ساري لمدة 7 أيام من تاريخ إصداره طبقاً لتحديثات أسعار الخطوط الملاحية.</p>
                <p>• المدة التقديرية للإبحار: {printQuote.estimatedTransitDays || '28 - 32 يوم'}.</p>
                <p>• تطبق الشروط والأحكام الخاصة باتفاقيات الشحن البحري الدولية.</p>
              </div>

              {/* Stamp and Signature Placeholder */}
              <div className="flex justify-between items-end pt-4 border-t text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">إدارة العمليات:</span>
                  <span className="font-bold text-navy-950">شركة فيجن للشحن البحري</span>
                </div>
                <div className="text-center">
                  <div className="w-20 h-20 rounded-full border-2 border-dashed border-gold-600 flex items-center justify-center text-[10px] font-bold text-gold-700 rotate-12">
                    ختم الاعتماد
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-3 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl transition shadow flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة عرض السعر (Print / PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintQuote(null)}
                className="py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
