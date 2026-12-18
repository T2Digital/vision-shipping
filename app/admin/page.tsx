'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Ship,
  Calculator,
  CreditCard,
  Search,
  CheckCircle2,
  Truck,
  Upload,
  Users,
  Ban,
  Lock,
  MessageSquare,
  ShoppingBag,
  Boxes,
  Settings,
  QrCode,
  Plus,
  Download,
  ExternalLink,
  LogOut,
  BarChart3,
  RefreshCw,
  Factory,
  Activity,
  Eye,
  X,
  Menu,
  Power,
  Send,
  ScanLine,
  Command as CommandIcon,
  LayoutGrid,
  List,
  Printer,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { SHIPPING_STAGES } from '@/lib/stages';
import { generateWhatsAppLink, buildWhatsAppMessage } from '@/lib/communication';
import { useToast } from '@/components/ui/ToastProvider';
import { useTranslation } from '@/lib/i18n';
import { evaluateStageGovernance } from '@/lib/governance';
import CommandPalette from '@/components/futuristic/CommandPalette';
import ThermalBarcodeLabelModal from '@/components/futuristic/ThermalBarcodeLabelModal';

const WarehouseScannerHUD = dynamic(
  () => import('@/components/futuristic/WarehouseScannerHUD'),
  { ssr: false }
);
const GovernedKanbanBoard = dynamic(
  () => import('@/components/futuristic/GovernedKanbanBoard'),
  { ssr: false }
);
const AdminAnalyticsCharts = dynamic(
  () => import('@/components/futuristic/AdminAnalyticsCharts'),
  { ssr: false }
);

type AdminModule =
  | 'overview'
  | 'scanner_hud'
  | 'quotes'
  | 'shipments'
  | 'containers'
  | 'market'
  | 'couriers'
  | 'finance'
  | 'whatsapp_settings'
  | 'staff_audit';

export default function EnterpriseAdminERP() {
  const router = useRouter();
  const { toast } = useToast();
  const { tx, lang, setLang, isRTL } = useTranslation();

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [activeModule, setActiveModule] = useState<AdminModule>('overview');
  const [marketSubTab, setMarketSubTab] = useState<'orders' | 'products' | 'suppliers'>('orders');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Core Data Collections
  const [quotes, setQuotes] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [whatsappState, setWhatsappState] = useState<any>(null);

  // Modals State
  const [pricingQuote, setPricingQuote] = useState<any>(null);
  const [priceForm, setPriceForm] = useState({
    seaFreight: '1850',
    originCharges: '180',
    destCharges: '260',
    domesticCost: '120',
    extraServices: '90',
    transitDays: '22 - 28 يوم',
    notes: 'السعر شامل التجميع والفحص وتوثيق الطرود قبل الإبحار',
  });

  const [stageShipment, setStageShipment] = useState<any>(null);
  const [stageForm, setStageForm] = useState({
    stageIndex: 3,
    location: '',
    notes: '',
    containerNumber: '',
    vesselName: '',
    billOfLading: '',
    acidNumber: '',
    scanVerified: true,
    adminOverride: false,
    overrideReason: '',
  });
  const [shipmentsViewMode, setShipmentsViewMode] = useState<'KANBAN' | 'LIST'>('KANBAN');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [barcodeLabelShipment, setBarcodeLabelShipment] = useState<any>(null);

  const [dispatchShipment, setDispatchShipment] = useState<any>(null);
  const [dispatchForm, setDispatchForm] = useState({
    domesticCourierId: '',
    domesticAwb: '',
    domesticDriverName: '',
    domesticDriverPhone: '',
    deliveryCostUSD: '45',
    domesticStatus: 'IN_TRANSIT',
  });

  const [docShipment, setDocShipment] = useState<any>(null);
  const [docForm, setDocForm] = useState({ title: '', docType: 'BL', fileUrl: '' });
  const [uploadingFile, setUploadingFile] = useState(false);

  // Master Container Creation & Batch Update
  const [newContainerForm, setNewContainerForm] = useState({
    containerNumber: '',
    containerType: '40HC',
    vesselName: '',
    originPort: 'Ningbo / Yiwu',
    destinationCountry: 'EG',
    destinationPort: 'ميناء العين السخنة',
  });
  const [batchContainerModal, setBatchContainerModal] = useState<any>(null);
  const [batchStageIndex, setBatchStageIndex] = useState(6);
  const [batchNotes, setBatchNotes] = useState('');

  // Market Forms (Add Supplier & Add Product)
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [supForm, setSupForm] = useState({
    nameAr: '',
    nameEn: '',
    city: 'Shenzhen',
    specialtyAr: '',
    contractBadge: 'مورد متعاقد ومفحوص من VISION',
  });

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [prodForm, setProdForm] = useState({
    supplierId: '',
    titleAr: '',
    descriptionAr: '',
    category: 'SOLAR_ENERGY',
    basePriceUSD: '120',
    moq: '10',
    unitNameAr: 'قطعة',
    unitWeightKg: '2.5',
    unitVolumeCBM: '0.02',
    stockEgypt: '25',
    stockSaudi: '40',
    stockUAE: '50',
    imageUrl: '',
  });

  // Add Domestic Courier Form
  const [showAddCourier, setShowAddCourier] = useState(false);
  const [courierForm, setCourierForm] = useState({
    nameAr: '',
    countryCode: 'EG',
    coverageZones: '',
    baseFeeUSD: '8',
    ratePerKgUSD: '0.35',
    ratePerCbmUSD: '18',
    estimatedDays: '1 - 3 أيام',
    trackingUrlTemplate: '',
    apiAdapterType: 'MANUAL',
  });

  // Add Staff / User Form
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'OPERATIONS',
    password: '',
  });

  // WhatsApp Test Message & Saving Settings
  const [waLoading, setWaLoading] = useState(false);
  const [testWaPhone, setTestWaPhone] = useState('');
  const [testWaMsg, setTestWaMsg] = useState('مرحباً بك من غرفة عمليات VISION SHIPPING & TRADE! 🚢');
  const [savingSettings, setSavingSettings] = useState(false);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);

  const loadAllERPData = useCallback(async (role: string) => {
    setLoading(true);
    try {
      const baseCalls = [
        fetch('/api/quotes').then((r) => r.json()),
        fetch('/api/shipments').then((r) => r.json()),
        fetch('/api/orders').then((r) => r.json()),
        fetch('/api/products').then((r) => r.json()),
        fetch('/api/suppliers').then((r) => r.json()),
        fetch('/api/couriers').then((r) => r.json()),
        fetch('/api/payments').then((r) => r.json()),
        fetch('/api/settings').then((r) => r.json()),
      ];

      const [qData, sData, oData, pData, supData, cData, payData, setData] = await Promise.all(baseCalls);

      if (qData.success) setQuotes(qData.quotes || []);
      if (sData.success) setShipments(sData.shipments || []);
      if (oData.success) setOrders(oData.orders || []);
      if (pData.success) setProducts(pData.products || []);
      if (supData.success) {
        setSuppliers(supData.suppliers || []);
        if (supData.suppliers?.[0]) {
          setProdForm((prev) => ({ ...prev, supplierId: prev.supplierId || supData.suppliers[0].id }));
        }
      }
      if (cData.success) setCouriers(cData.couriers || []);
      if (payData.success) setTransactions(payData.transactions || []);
      if (setData.success) setSettings(setData.settings || {});

      if (['ADMIN', 'OPERATIONS', 'PRICING'].includes(role)) {
        const [contRes, waRes] = await Promise.all([
          fetch('/api/containers').then((r) => r.json()),
          fetch('/api/whatsapp').then((r) => r.json()),
        ]);
        if (contRes.success) setContainers(contRes.containers || []);
        if (waRes.success) setWhatsappState(waRes.whatsapp);
      }

      if (role === 'ADMIN') {
        const [uRes, audRes] = await Promise.all([
          fetch('/api/users').then((r) => r.json()),
          fetch('/api/audit-logs').then((r) => r.json()),
        ]);
        if (uRes.success) setUsers(uRes.users || []);
        if (audRes.success) setAuditLogs(audRes.logs || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const verifyStaff = async () => {
      try {
        const res = await fetch('/api/auth');
        const data = await res.json();
        if (!data.success || !data.user) {
          router.push('/login?redirect=/admin');
          return;
        }
        const u = data.user;
        setCurrentUser(u);
        localStorage.setItem('vision_user', JSON.stringify(u));

        if (u.role === 'CLIENT') {
          setAccessDenied(true);
          return;
        }

        if (u.role === 'PRICING') setActiveModule('quotes');
        else if (u.role === 'OPERATIONS') setActiveModule('shipments');
        else if (u.role === 'FINANCE') setActiveModule('finance');
        else setActiveModule('overview');

        await loadAllERPData(u.role);
      } catch {
        router.push('/login');
      }
    };
    verifyStaff();
  }, [router, loadAllERPData]);

  // Auto-poll WhatsApp QR status while CONNECTING or QR_READY
  useEffect(() => {
    if (
      activeModule !== 'whatsapp_settings' ||
      (whatsappState?.status !== 'QR_READY' && whatsappState?.status !== 'CONNECTING')
    ) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/whatsapp');
        const data = await res.json();
        if (data.success) setWhatsappState(data.whatsapp);
      } catch {}
    }, 2500);
    return () => clearInterval(timer);
  }, [activeModule, whatsappState?.status]);

  // Escape Key listener to dismiss any open Admin modal cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPricingQuote(null);
        setStageShipment(null);
        setDispatchShipment(null);
        setDocShipment(null);
        setBatchContainerModal(null);
        setReceiptPreviewUrl(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const role = currentUser?.role || 'OPERATIONS';

  const handleUploadHelper = async (file: File): Promise<string | null> => {
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.success) {
        toast('تم رفع الملف بنجاح', `${data.fileName} (${data.storageType})`, 'success');
        return data.fileUrl;
      }
      toast('فشل رفع الملف', data.error, 'error');
      return null;
    } catch {
      toast('خطأ في الاتصال أثناء الرفع', '', 'error');
      return null;
    } finally {
      setUploadingFile(false);
    }
  };

  // 1. Export CSV Report
  const handleExportCSV = () => {
    const headers = ['TrackingNumber', 'ClientName', 'Country', 'DestinationPort', 'Stage', 'TotalUSD', 'PaidUSD', 'PaymentStatus'];
    const rows = shipments.map((s) => [
      s.trackingNumber,
      `"${(s.clientName || '').replace(/"/g, '""')}"`,
      s.destinationCountry || 'EG',
      `"${(s.destinationPort || '').replace(/"/g, '""')}"`,
      s.currentStageIndex,
      s.totalAmountUSD,
      s.paidAmountUSD,
      s.paymentStatus,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VISION_SHIPPING_REPORT_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast('تم تصدير تقرير Excel / CSV بنجاح', `عدد الشحنات: ${shipments.length}`, 'gold');
  };

  // 2. Pricing Quote Submit
  const handlePriceQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pricingQuote) return;
    const res = await fetch(`/api/quotes/${pricingQuote.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'PRICE_QUOTE',
        seaFreightCost: priceForm.seaFreight,
        originCharges: priceForm.originCharges,
        destCharges: priceForm.destCharges,
        domesticDeliveryCost: priceForm.domesticCost,
        extraServicesCost: priceForm.extraServices,
        estimatedTransitDays: priceForm.transitDays,
        quoteNotes: priceForm.notes,
      }),
    });
    const data = await res.json();
    if (data.success) {
      toast('تم إصدار وإرسال عرض السعر للعميل!', 'تم إرسال تنبيه المنصة وإشعار واتساب التلقائي', 'success');
      setPricingQuote(null);
      loadAllERPData(role);
    } else {
      toast('فشل التسعير', data.error, 'error');
    }
  };

  // 3. Update Shipment Stage
  const handleStageUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stageShipment) return;
    const res = await fetch(`/api/shipments/${stageShipment.id}/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...stageForm, financialOverride: stageForm.adminOverride }),
    });
    const data = await res.json();
    if (data.success) {
      toast('تم تحديث المرحلة وإشعار العميل!', `المرحلة ${stageForm.stageIndex}/11`, 'success');
      setStageShipment(null);
      loadAllERPData(role);
    } else {
      toast('فشل التحديث', data.error, 'error');
    }
  };

  // 4. Assign Domestic Last-Mile Courier
  const handleDomesticDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchShipment) return;
    const res = await fetch(`/api/shipments/${dispatchShipment.id}/delivery`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deliveryType: 'WAREHOUSE_DELIVERY',
        ...dispatchForm,
      }),
    });
    const data = await res.json();
    if (data.success) {
      toast('تم إسناد الشحنة لشركة التوصيل الداخلي!', `بوليصة: ${dispatchForm.domesticAwb || 'معتمدة'}`, 'success');
      setDispatchShipment(null);
      loadAllERPData(role);
    } else {
      toast('تعذر الإسناد', data.error, 'error');
    }
  };

  // 5. Upload Shipment Document
  const handleDocSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docShipment || !docForm.fileUrl) return;
    const res = await fetch(`/api/shipments/${docShipment.id}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(docForm),
    });
    if (res.ok) {
      toast('تم إرفاق المستند بالشحنة بنجاح', docForm.title, 'success');
      setDocShipment(null);
      setDocForm({ title: '', docType: 'BL', fileUrl: '' });
      loadAllERPData(role);
    }
  };

  // 6. Create & Batch-Update Master Container
  const handleCreateContainer = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/containers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newContainerForm),
    });
    const data = await res.json();
    if (data.success) {
      toast('تم فتح حاوية تجميع أم جديدة!', data.container.containerCode, 'gold');
      setNewContainerForm({ ...newContainerForm, containerNumber: '', vesselName: '' });
      loadAllERPData(role);
    }
  };

  const handleBatchContainerAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchContainerModal) return;
    const res = await fetch('/api/containers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: batchContainerModal.id,
        stageIndex: batchStageIndex,
        notes: batchNotes,
      }),
    });
    const data = await res.json();
    if (data.success) {
      toast(
        'تحديث جماعي ناجح للحاوية الأم!',
        `تم تحديث وإشعار ${data.cascadedShipments} شحنة مرتبطة بضغطة واحدة`,
        'gold'
      );
      setBatchContainerModal(null);
      loadAllERPData(role);
    }
  };

  // 7. Marketplace CRUD (Supplier, Product, Order Status)
  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(supForm),
    });
    const data = await res.json();
    if (data.success) {
      toast('تم تسجيل المورد الصيني المعتمد', data.supplier.nameAr, 'success');
      setShowAddSupplier(false);
      loadAllERPData(role);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...prodForm,
        images: prodForm.imageUrl
          ? [prodForm.imageUrl]
          : ['https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80'],
      }),
    });
    const data = await res.json();
    if (data.success) {
      toast('تم نشر المنتج في متجر الدول الثلاث!', data.product.sku, 'gold');
      setShowAddProduct(false);
      loadAllERPData(role);
    }
  };

  const handleQuickStockUpdate = async (product: any, eg: number, sa: number, ae: number) => {
    const res = await fetch('/api/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: product.id, stockEgypt: eg, stockSaudi: sa, stockUAE: ae }),
    });
    if (res.ok) {
      toast('تم تحديث المخزون الإقليمي فوراً', product.sku, 'success');
      loadAllERPData(role);
    }
  };

  // 8. Create Domestic Courier
  const handleCreateCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/couriers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(courierForm),
    });
    const data = await res.json();
    if (data.success) {
      toast('تمت إضافة شركة الشحن الداخلي', data.courier.nameAr, 'success');
      setShowAddCourier(false);
      loadAllERPData(role);
    }
  };

  // 9. Finance Receipt Review (Approve / Reject)
  const handleReviewTransaction = async (txId: string, decision: 'APPROVE' | 'REJECT') => {
    const res = await fetch('/api/payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transactionId: txId, decision }),
    });
    const data = await res.json();
    if (data.success) {
      toast(
        decision === 'APPROVE' ? 'تم اعتماد الإيصال وقيد المبلغ!' : 'تم رفض الإيصال وإشعار العميل',
        '',
        decision === 'APPROVE' ? 'success' : 'info'
      );
      loadAllERPData(role);
    }
  };

  // 10. Save System Settings & Toggle Paymob Instantly
  const handleSaveSettings = async (overrideUpdates?: Record<string, string>) => {
    setSavingSettings(true);
    try {
      const payload = overrideUpdates ? { ...settings, ...overrideUpdates } : settings;
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        toast('تم حفظ وتطبيق إعدادات النظام فوراً!', '', 'gold');
      } else {
        toast('تعذر حفظ الإعدادات', data.error, 'error');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  // 11. Baileys WhatsApp Pairing Actions
  const handleWhatsAppAction = async (action: 'GENERATE_QR' | 'DISCONNECT' | 'SEND_MESSAGE') => {
    setWaLoading(true);
    try {
      const res = await fetch('/api/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          phone: testWaPhone,
          message: testWaMsg,
        }),
      });
      const data = await res.json();
      if (data.whatsapp) setWhatsappState(data.whatsapp);

      if (action === 'SEND_MESSAGE') {
        if (data.sent) toast('تم إرسال رسالة واتساب بنجاح!', `إلى: ${testWaPhone}`, 'success');
        else toast('تنبيه إرسال واتساب', data.reason || 'تأكد من مسح الـ QR أولاً', 'info');
      } else if (action === 'DISCONNECT') {
        toast('تم فصل جلسة واتساب ومسح الاقتران', '', 'info');
      } else {
        toast('جاري الاتصال وتوليد رمز الـ QR...', data.whatsapp?.lastEvent, 'gold');
      }
    } finally {
      setWaLoading(false);
    }
  };

  // 12. Create Staff / User
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(staffForm),
    });
    const data = await res.json();
    if (data.success) {
      toast('تم إنشاء الحساب بنجاح!', `${data.user.name} (${data.user.role})`, 'success');
      setShowAddStaff(false);
      setStaffForm({ name: '', email: '', phone: '', role: 'OPERATIONS', password: '' });
      loadAllERPData(role);
    } else {
      toast('تعذر إنشاء الحساب', data.error, 'error');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth?action=logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('vision_user');
    window.dispatchEvent(new Event('vision-auth-change'));
    router.push('/login');
  };

  if (accessDenied) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-navy-950">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center space-y-4 shadow-2xl">
          <Lock className="w-12 h-12 text-red-600 mx-auto" />
          <h2 className="text-xl font-black text-navy-950">منطقة إدارية مقيدة الصلاحية</h2>
          <p className="text-xs text-slate-600">هذا الحساب مسجل كعميل ولا يملك تصريح دخول لغرفة العمليات الإدارية.</p>
          <Link href="/portal" className="inline-block py-3 px-6 bg-navy-950 text-gold-400 font-black text-xs rounded-xl">
            العودة لبوابة العميل ➔
          </Link>
        </div>
      </div>
    );
  }

  // Filter sidebar modules strictly by server-authenticated staff role
  const allNavModules: Array<{ id: AdminModule; label: string; icon: any; roles: string[]; badge?: number }> = [
    { id: 'overview', label: tx('مركز المؤشرات والتقارير BI', 'Executive BI & Analytics'), icon: BarChart3, roles: ['ADMIN', 'PRICING', 'OPERATIONS', 'FINANCE'] },
    { id: 'scanner_hud', label: tx('ماسح الباركود والحوكمة 📷', 'Live Barcode Scanner HUD'), icon: ScanLine, roles: ['ADMIN', 'OPERATIONS'] },
    { id: 'shipments', label: tx('كانبان المراحل الـ 11 والشحنات', '11-Stage Governed Kanban'), icon: Ship, roles: ['ADMIN', 'OPERATIONS'], badge: shipments.length },
    { id: 'quotes', label: tx('طلبات وعروض الأسعار', 'Quotes & Pricing Desk'), icon: Calculator, roles: ['ADMIN', 'PRICING'], badge: quotes.filter((q) => q.status === 'PENDING').length },
    { id: 'containers', label: tx('الحاويات الأم المجمعة LCL', 'LCL Master Containers'), icon: Boxes, roles: ['ADMIN', 'OPERATIONS'], badge: containers.length },
    { id: 'market', label: tx('متجر الموردين والطلبات', 'Factory Marketplace ERP'), icon: ShoppingBag, roles: ['ADMIN', 'PRICING', 'OPERATIONS'], badge: orders.length },
    { id: 'couriers', label: tx('شركات الشحن الداخلي', 'Domestic Couriers Hub'), icon: Truck, roles: ['ADMIN', 'OPERATIONS'] },
    { id: 'finance', label: tx('الماليات واعتماد الإيصالات', 'Finance & Receipts'), icon: CreditCard, roles: ['ADMIN', 'FINANCE'], badge: transactions.filter((t) => t.status === 'UNDER_REVIEW').length },
    { id: 'whatsapp_settings', label: tx('بوت واتساب و Paymob والإعدادات', 'WhatsApp QR, Paymob & Settings'), icon: QrCode, roles: ['ADMIN'] },
    { id: 'staff_audit', label: tx('الموظفون والعملاء والرقابة', 'Staff RBAC & Audit Trail'), icon: ShieldCheck, roles: ['ADMIN'] },
  ];
  const navModules = allNavModules.filter((m) => m.roles.includes(role));

  const qSearch = globalSearch.trim().toLowerCase();
  const filteredShipments = shipments.filter(
    (s) =>
      !qSearch ||
      s.trackingNumber?.toLowerCase().includes(qSearch) ||
      s.clientName?.toLowerCase().includes(qSearch) ||
      s.containerNumber?.toLowerCase().includes(qSearch) ||
      s.acidNumber?.toLowerCase().includes(qSearch) ||
      s.domesticAwb?.toLowerCase().includes(qSearch)
  );

  const totalRevenueUSD =
    shipments.reduce((a, s) => a + (s.totalAmountUSD || 0), 0) +
    orders.filter((o) => !o.linkedShipmentId).reduce((a, o) => a + (o.totalAmountUSD || 0), 0);
  const totalCollectedUSD =
    shipments.reduce((a, s) => a + (s.paidAmountUSD || 0), 0) +
    orders.filter((o) => !o.linkedShipmentId).reduce((a, o) => a + (o.paidAmountUSD || 0), 0);

  return (
    <div className="min-h-screen flex bg-slate-100/92 backdrop-blur-md text-slate-900">
      {/* ========================================================================= */}
      {/* 🧭 DEDICATED ADMIN ERP SIDEBAR (Glossy Dark-Sapphire Glass) */}
      {/* ========================================================================= */}
      <aside
        className={`fixed inset-y-0 ${
          isRTL ? 'right-0 border-l' : 'left-0 border-r'
        } z-50 w-72 luminous-blue-bar text-white border-sky-400/25 flex flex-col justify-between transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : isRTL ? 'translate-x-full' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Brand Logo */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3" dir="ltr">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-gold-400 to-amber-600 text-navy-950 flex items-center justify-center shadow-lg">
                <Ship className="w-6 h-6" />
              </div>
              <div>
                <div className="font-black text-base tracking-tight">
                  VISION <span className="text-gold-400">ERP</span>
                </div>
                <span className="text-[10px] text-slate-400 block">
                  {tx('نظام القيادة والتشغيل الموحد', 'Enterprise Command Suite')}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Authenticated Staff Card */}
          <div className="p-3.5 rounded-2xl bg-navy-900 border border-navy-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-white truncate">{currentUser?.name || 'جاري التحقق...'}</span>
              <span className="px-2 py-0.5 rounded-md bg-gold-500 text-navy-950 text-[9px] font-black">
                {role}
              </span>
            </div>
            <div className="text-[10px] font-mono text-slate-400 truncate">{currentUser?.email}</div>
          </div>

          {/* Navigation Modules */}
          <nav className="space-y-1.5">
            {navModules.map((mod) => {
              const Icon = mod.icon;
              const active = activeModule === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(mod.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-start transition-all ${
                    active
                      ? 'bg-gradient-to-r from-gold-500 to-amber-400 text-navy-950 font-black shadow-lg'
                      : 'text-slate-300 hover:bg-navy-900 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 text-start">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-navy-950' : 'text-gold-400'}`} />
                    <span className="leading-snug">{mod.label}</span>
                  </div>
                  {mod.badge !== undefined && mod.badge > 0 && (
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-black ${
                        active ? 'bg-navy-950 text-gold-400' : 'bg-navy-800 text-gold-400'
                      }`}
                    >
                      {mod.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-navy-800 space-y-2">
          <Link
            href="/"
            target="_blank"
            className="w-full py-2.5 px-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-slate-300 text-xs font-bold flex items-center justify-between transition"
          >
            <span>{tx('معاينة واجهة المنصة', 'Open Public Storefront')}</span>
            <ExternalLink className="w-3.5 h-3.5 text-gold-400" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 px-3 rounded-xl bg-red-950/50 hover:bg-red-900/60 text-red-300 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{tx('تسجيل الخروج الآمن', 'Sign Out')}</span>
          </button>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 🖥️ MAIN ERP WORKSPACE */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-3 sm:px-6 py-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 flex-1 min-w-0 max-w-md">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-navy-950 text-gold-400 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1 min-w-0">
              <Search
                className={`w-4 h-4 text-slate-400 absolute ${
                  isRTL ? 'right-3' : 'left-3'
                } top-1/2 -translate-y-1/2`}
              />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={tx(
                  'بحث فوري برقم الشحنة، الحاوية، ACID، AWB، أو العميل...',
                  'Instant search by Tracking #, Container, ACID, AWB, or Client...'
                )}
                className={`w-full ${
                  isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'
                } py-2 rounded-xl bg-slate-100 border border-slate-200 focus:bg-white focus:border-gold-500 text-xs font-bold outline-none`}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Scanner Trigger Button */}
            {['ADMIN', 'OPERATIONS'].includes(role) && (
              <button
                type="button"
                onClick={() => setActiveModule('scanner_hud')}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-gold-500 to-amber-400 text-navy-950 font-black text-xs shadow-sm flex items-center gap-1.5 transition active:scale-95"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tx('مسح باركود', 'Scan Code')}</span>
              </button>
            )}

            {/* Global Command Palette Trigger (Ctrl + K) */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-navy-950 text-gold-400 font-mono text-[11px] font-black shadow-sm"
              title="Command Palette (Ctrl+K)"
            >
              <CommandIcon className="w-3 h-3" />
              <span>Ctrl+K</span>
            </button>

            {/* Language Switcher Pill inside Admin ERP */}
            <div className="flex items-center bg-slate-100 border border-slate-200 rounded-xl p-0.5 text-[11px] font-black">
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  lang === 'ar' ? 'bg-navy-950 text-gold-400 shadow-sm' : 'text-slate-500 hover:text-navy-950'
                }`}
              >
                عربي
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  lang === 'en' ? 'bg-navy-950 text-gold-400 shadow-sm' : 'text-slate-500 hover:text-navy-950'
                }`}
              >
                EN
              </button>
            </div>

            {/* Paymob Quick Status Indicator */}
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border ${
                settings.paymob_enabled === 'true'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>
                Paymob:{' '}
                {settings.paymob_enabled === 'true'
                  ? tx('مفعّلة', 'Active')
                  : tx('مخفية', 'Hidden')}
              </span>
            </span>

            <button
              type="button"
              onClick={() => loadAllERPData(role)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-950 transition"
              title={tx('تحديث البيانات', 'Refresh ERP Data')}
              aria-label={tx('تحديث البيانات', 'Refresh ERP Data')}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        {/* Dynamic Module Content */}
        <div className="p-4 sm:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {/* ===================================================================== */}
          {/* MODULE 1: OVERVIEW & ANALYTICS */}
          {/* ===================================================================== */}
          {activeModule === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-navy-950">
                    {tx('مركز المؤشرات والتقارير التنفيذية', 'Executive Analytics & Operations Overview')}
                  </h1>
                  <p className="text-xs text-slate-500">
                    {tx(
                      'متابعة حية للشحن البحري، متجر المصانع الإقليمي، والتدفقات المالية',
                      'Real-time telemetry across sea freight, regional factory marketplace, and revenue'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="py-2.5 px-5 rounded-xl bg-navy-950 hover:bg-navy-900 text-gold-400 font-black text-xs shadow flex items-center gap-2 self-start"
                >
                  <Download className="w-4 h-4" />
                  <span>{tx('تصدير التقرير الشامل Excel / CSV', 'Export Master CSV Report')}</span>
                </button>
              </div>

              {/* KPI Grid with Shimmer Skeleton to eliminate initial $0 flash */}
              {loading && shipments.length === 0 ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-28 rounded-3xl skeleton-shimmer border border-slate-200" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
                    <span className="text-xs text-slate-400 font-bold block">
                      {tx('إجمالي حجم الأعمال', 'Total Gross Volume')}
                    </span>
                    <div className="text-2xl font-black text-navy-950 font-mono ltr-num block">
                      ${totalRevenueUSD.toLocaleString()}
                    </div>
                    <span className="text-[11px] text-emerald-600 font-bold block">
                      {tx('محصّل:', 'Collected:')} <span className="ltr-num">${totalCollectedUSD.toLocaleString()}</span>
                    </span>
                  </div>

                  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
                    <span className="text-xs text-slate-400 font-bold block">
                      {tx('الشحنات البحرية النشطة', 'Active Sea Shipments')}
                    </span>
                    <div className="text-2xl font-black text-navy-950 ltr-num block">{shipments.length}</div>
                    <span className="text-[11px] text-blue-600 font-bold block">
                      {containers.length} {tx('حاويات أم مجمعة', 'LCL Master Containers')}
                    </span>
                  </div>

                  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
                    <span className="text-xs text-slate-400 font-bold block">
                      {tx('طلبات متجر الموردين', 'Marketplace Orders')}
                    </span>
                    <div className="text-2xl font-black text-navy-950 ltr-num block">{orders.length}</div>
                    <span className="text-[11px] text-amber-600 font-bold block">
                      {products.length} {tx('منتج في 3 دول', 'Products across 3 countries')}
                    </span>
                  </div>

                  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
                    <span className="text-xs text-slate-400 font-bold block">
                      {tx('طلبات تسعير قيد الانتظار', 'Pending Quote Requests')}
                    </span>
                    <div className="text-2xl font-black text-amber-600 ltr-num block">
                      {quotes.filter((q) => q.status === 'PENDING').length}
                    </div>
                    <span className="text-[11px] text-slate-500 font-bold block">
                      {tx('إجمالي العروض:', 'Total Quotes:')} {quotes.length}
                    </span>
                  </div>
                </div>
              )}

              {/* Regional Market Breakdown (Egypt, Saudi Arabia, UAE) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(
                  [
                    { code: 'EG', flag: '🇪🇬', name: tx('سوق مصر (EGP)', 'Egypt Market (EGP)'), rate: settings.rate_usd_to_egp || '50.25' },
                    { code: 'SA', flag: '🇸🇦', name: tx('سوق السعودية (SAR)', 'Saudi Market (SAR)'), rate: settings.rate_usd_to_sar || '3.75' },
                    { code: 'AE', flag: '🇦🇪', name: tx('سوق الإمارات (AED)', 'UAE Market (AED)'), rate: settings.rate_usd_to_aed || '3.67' },
                  ] as const
                ).map((reg) => {
                  const regShipments = shipments.filter((s) => (s.destinationCountry || 'EG') === reg.code).length;
                  const regOrders = orders.filter((o) => o.countryCode === reg.code).length;
                  const regCouriers = couriers.filter((c) => c.countryCode === reg.code).length;
                  return (
                    <div key={reg.code} className="bg-navy-950 text-white p-5 rounded-3xl border border-navy-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-sm flex items-center gap-2">
                          <span className="text-lg">{reg.flag}</span> {reg.name}
                        </span>
                        <span className="text-[11px] font-mono text-gold-400 ltr-num whitespace-nowrap">
                          $1 = {reg.rate}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                        <div className="bg-navy-900 p-2 rounded-xl">
                          <strong className="block text-gold-400 text-base ltr-num">{regShipments}</strong>
                          <span className="text-[10px] text-slate-400">{tx('شحنات', 'Shipments')}</span>
                        </div>
                        <div className="bg-navy-900 p-2 rounded-xl">
                          <strong className="block text-emerald-400 text-base ltr-num">{regOrders}</strong>
                          <span className="text-[10px] text-slate-400">{tx('طلبات متجر', 'Orders')}</span>
                        </div>
                        <div className="bg-navy-900 p-2 rounded-xl">
                          <strong className="block text-sky-400 text-base ltr-num">{regCouriers}</strong>
                          <span className="text-[10px] text-slate-400">{tx('شركات توصيل', 'Couriers')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interactive Recharts Executive BI Analytics */}
              <AdminAnalyticsCharts shipments={shipments} orders={orders} />
            </div>
          )}

          {/* ===================================================================== */}
          {/* MODULE 1.5: LIVE WAREHOUSE BARCODE / QR SCANNER & GOVERNANCE HUD */}
          {/* ===================================================================== */}
          {activeModule === 'scanner_hud' && (
            <WarehouseScannerHUD
              role={role}
              onShipmentUpdated={() => loadAllERPData(role)}
            />
          )}

          {/* ===================================================================== */}
          {/* MODULE 2: QUOTES & PRICING DESK */}
          {/* ===================================================================== */}
          {activeModule === 'quotes' && (
            <div className="space-y-4">
              <h1 className="text-xl font-black text-navy-950">مكتب التسعير وطلبات الشحن البحري ({quotes.length})</h1>
              {quotes.map((q) => (
                <div key={q.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                    <div>
                      <span className="font-mono font-black text-sm text-navy-950">{q.requestNumber}</span>
                      <span className="text-xs text-slate-500 block">
                        العميل: <strong>{q.clientName}</strong> ({q.clientPhone}) • ماركة: {q.user?.shippingMark || 'عام'}
                      </span>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800">
                      {q.status} {q.quotedPriceUSD ? `• $${q.quotedPriceUSD}` : ''}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div><span className="text-slate-400 block">المسار:</span><strong>{q.supplierCity} ➔ {q.destinationPort} ({q.destinationCountry})</strong></div>
                    <div><span className="text-slate-400 block">النوع:</span><strong>{q.shippingType}</strong></div>
                    <div><span className="text-slate-400 block">الحجم والوزن:</span><strong>{q.volumeCBM || '-'} CBM • {q.grossWeight || '-'} كجم</strong></div>
                    <div><span className="text-slate-400 block">البضاعة:</span><strong>{q.cargoType}</strong></div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setPricingQuote(q)}
                      className="py-2 px-4 rounded-xl bg-navy-950 text-gold-400 font-black text-xs"
                    >
                      {q.quotedPriceUSD ? 'تعديل عرض السعر' : 'إصدار عرض سعر رسمي'}
                    </button>

                    {q.status === 'QUOTED' && !q.shipment && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/quotes/${q.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'ACCEPT_QUOTE' }),
                          });
                          if (res.ok) {
                            toast('تم تحويل العرض لشحنة مؤكدة!', '', 'success');
                            loadAllERPData(role);
                          }
                        }}
                        className="py-2 px-4 rounded-xl bg-emerald-600 text-white font-black text-xs"
                      >
                        تحويل فوري لشحنة (11 مرحلة)
                      </button>
                    )}

                    <a
                      href={generateWhatsAppLink(
                        q.clientPhone,
                        buildWhatsAppMessage('QUOTE', {
                          clientName: q.clientName,
                          requestNumber: q.requestNumber,
                          totalUSD: q.quotedPriceUSD || 0,
                          transitDays: q.estimatedTransitDays,
                        })
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>مراسلة واتساب مباشر</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ===================================================================== */}
          {/* MODULE 3: SHIPMENTS, 11-STAGE GOVERNED KANBAN & LAST-MILE DISPATCH */}
          {/* ===================================================================== */}
          {activeModule === 'shipments' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-black text-navy-950">
                  {tx(
                    `إدارة وحوكمة الشحنات البحرية (${filteredShipments.length})`,
                    `Governed Maritime Shipments Pipeline (${filteredShipments.length})`
                  )}
                </h1>

                <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShipmentsViewMode('KANBAN')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
                      shipmentsViewMode === 'KANBAN'
                        ? 'bg-navy-950 text-gold-400 shadow'
                        : 'text-slate-600 hover:text-navy-950'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>{tx('لوحة Kanban باللمس والسحب', '11-Stage Kanban Board')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShipmentsViewMode('LIST')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
                      shipmentsViewMode === 'LIST'
                        ? 'bg-navy-950 text-gold-400 shadow'
                        : 'text-slate-600 hover:text-navy-950'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>{tx('عرض البطاقات التفصيلي', 'Detailed Cards')}</span>
                  </button>
                </div>
              </div>

              {shipmentsViewMode === 'KANBAN' && (
                <GovernedKanbanBoard
                  shipments={filteredShipments}
                  role={role}
                  onRefresh={() => loadAllERPData(role)}
                  onPrintBarcode={(s) => setBarcodeLabelShipment(s)}
                  onOpenStageModal={(s, targetIdx) => {
                    setStageShipment(s);
                    setStageForm({
                      stageIndex: targetIdx,
                      location: '',
                      notes: '',
                      containerNumber: s.containerNumber || '',
                      vesselName: s.vesselName || '',
                      billOfLading: s.billOfLading || '',
                      acidNumber: s.acidNumber || '',
                      scanVerified: true,
                      adminOverride: false,
                      overrideReason: '',
                    });
                  }}
                />
              )}

              {shipmentsViewMode === 'LIST' && filteredShipments.map((s) => (
                <div key={s.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                    <div>
                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <span className="font-mono font-black text-base text-navy-950 ltr-num">{s.trackingNumber}</span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-gold-50 text-gold-700 border border-gold-200">
                          {tx(`المرحلة ${s.currentStageIndex}/11:`, `Stage ${s.currentStageIndex}/11:`)} {s.currentStatusText}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {tx('العميل:', 'Client:')} <strong>{s.clientName}</strong> ({s.clientPhone}) • {s.supplierCity} ➔ {s.destinationPort}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBarcodeLabelShipment(s)}
                        className="py-2 px-3 rounded-xl bg-gold-50 hover:bg-gold-100 text-navy-950 border border-gold-300 font-black text-xs flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{tx('ملصق باركود 4×6"', '4×6" Barcode')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setStageShipment(s);
                          setStageForm({
                            stageIndex: Math.min(11, (s.currentStageIndex || 1) + 1),
                            location: '',
                            notes: '',
                            containerNumber: s.containerNumber || '',
                            vesselName: s.vesselName || '',
                            billOfLading: s.billOfLading || '',
                            acidNumber: s.acidNumber || '',
                            scanVerified: true,
                            adminOverride: false,
                            overrideReason: '',
                          });
                        }}
                        className="py-2 px-4 rounded-xl bg-navy-950 text-gold-400 font-black text-xs"
                      >
                        {tx('تحديث المرحلة (محكوم)', 'Advance Stage (Governed)')}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDispatchShipment(s);
                          const countryCouriers = couriers.filter(
                            (c) => c.countryCode === (s.destinationCountry || 'EG')
                          );
                          setDispatchForm({
                            domesticCourierId: s.domesticCourierId || countryCouriers[0]?.id || '',
                            domesticAwb: s.domesticAwb || '',
                            domesticDriverName: s.domesticDriverName || '',
                            domesticDriverPhone: s.domesticDriverPhone || '',
                            deliveryCostUSD: String(s.deliveryCostUSD || 45),
                            domesticStatus: s.domesticStatus || 'IN_TRANSIT',
                          });
                        }}
                        className="py-2 px-4 rounded-xl bg-amber-500 text-navy-950 font-black text-xs flex items-center gap-1.5"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>إسناد شركة شحن داخلي</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDocShipment(s)}
                        className="py-2 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-950 font-bold text-xs flex items-center gap-1"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>رفع مستند ({s.documents?.length || 0})</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs text-slate-600">
                    <div><span className="text-slate-400 block">الحاوية / السفينة:</span><strong>{s.containerNumber || '-'} • {s.vesselName || '-'}</strong></div>
                    <div><span className="text-slate-400 block">رقم ACID:</span><strong className="font-mono">{s.acidNumber || 'لم يدرج'}</strong></div>
                    <div><span className="text-slate-400 block">شركة التوصيل الداخلي:</span><strong>{s.domesticCourier?.nameAr || 'غير مسند'}</strong></div>
                    <div><span className="text-slate-400 block">بوليصة التوصيل AWB:</span><strong className="font-mono text-amber-700">{s.domesticAwb || '-'}</strong></div>
                    <div><span className="text-slate-400 block">الماليات:</span><strong>${s.paidAmountUSD} / ${s.totalAmountUSD}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ===================================================================== */}
          {/* MODULE 4: MASTER CONTAINERS (LCL CONSOLIDATION) */}
          {/* ===================================================================== */}
          {activeModule === 'containers' && (
            <div className="space-y-6">
              <h1 className="text-xl font-black text-navy-950">تجميع الحاويات الأم لشحنات الـ LCL ({containers.length})</h1>

              <form onSubmit={handleCreateContainer} className="bg-white p-5 rounded-3xl border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">رقم الحاوية الملاحية</label>
                  <input
                    type="text"
                    required
                    placeholder="MSCU8829104"
                    value={newContainerForm.containerNumber}
                    onChange={(e) => setNewContainerForm({ ...newContainerForm, containerNumber: e.target.value })}
                    className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">المقاس</label>
                  <select
                    value={newContainerForm.containerType}
                    onChange={(e) => setNewContainerForm({ ...newContainerForm, containerType: e.target.value })}
                    className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
                  >
                    <option value="20ft">20ft (28 CBM)</option>
                    <option value="40ft">40ft (58 CBM)</option>
                    <option value="40HC">40HC (68 CBM)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">اسم الباخرة</label>
                  <input
                    type="text"
                    placeholder="COSCO / MSC..."
                    value={newContainerForm.vesselName}
                    onChange={(e) => setNewContainerForm({ ...newContainerForm, vesselName: e.target.value })}
                    className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">ميناء الوصول</label>
                  <input
                    type="text"
                    value={newContainerForm.destinationPort}
                    onChange={(e) => setNewContainerForm({ ...newContainerForm, destinationPort: e.target.value })}
                    className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
                  />
                </div>
                <button type="submit" className="py-2.5 px-4 rounded-xl bg-navy-950 text-gold-400 font-black text-xs flex items-center justify-center gap-1.5">
                  <Plus className="w-4 h-4" />
                  <span>فتح حاوية تجميع</span>
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {containers.map((c) => (
                  <div key={c.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono font-black text-sm text-navy-950">{c.containerCode}</span>
                        <span className="block text-xs text-slate-500">
                          حاوية: <strong>{c.containerNumber}</strong> ({c.containerType}) • {c.destinationPort}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchContainerModal(c);
                          setBatchStageIndex(Math.min(11, (c.currentStageIndex || 3) + 1));
                        }}
                        className="py-2 px-4 rounded-xl bg-gold-500 text-navy-950 font-black text-xs shadow"
                      >
                        تحديث جماعي للشحنات ({c.shipments?.length || 0})
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span>المساحة المشغولة: {c.usedCBM} من {c.maxCBM} CBM</span>
                        <span className="text-gold-600">{c.fillPercentage}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-navy-950 rounded-full" style={{ width: `${c.fillPercentage}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* MODULE 5: VISION MARKET ERP (ORDERS, PRODUCTS, SUPPLIERS) */}
          {/* ===================================================================== */}
          {activeModule === 'market' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-black text-navy-950">إدارة متجر الموردين والمنتجات (مصر • السعودية • الإمارات)</h1>
                <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border">
                  {[
                    { id: 'orders', label: `طلبات التوريد (${orders.length})` },
                    { id: 'products', label: `المنتجات والمخزون (${products.length})` },
                    { id: 'suppliers', label: `الموردون المتعاقدون (${suppliers.length})` },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setMarketSubTab(t.id as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                        marketSubTab === t.id ? 'bg-navy-950 text-gold-400 font-black' : 'text-slate-600'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {marketSubTab === 'orders' && (
                <div className="space-y-3">
                  {orders.map((ord) => (
                    <div key={ord.id} className="bg-white p-5 rounded-3xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                          <span className="font-mono font-black text-sm text-navy-950">{ord.orderNumber}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-100 font-bold">{ord.countryCode} • {ord.city}</span>
                          <span className="text-xs font-black text-emerald-700">
                            {ord.totalLocalAmount?.toLocaleString()} {ord.currencyCode}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          العميل: {ord.clientName} ({ord.clientPhone}) • الدفع: {ord.paymentMethod} ({ord.paymentStatus})
                        </p>
                      </div>

                      <select
                        value={ord.status}
                        onChange={async (e) => {
                          await fetch('/api/orders', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: ord.id, status: e.target.value }),
                          });
                          toast('تم تحديث حالة طلب المتجر', ord.orderNumber, 'success');
                          loadAllERPData(role);
                        }}
                        className="p-2.5 rounded-xl border bg-slate-50 text-xs font-black text-navy-950"
                      >
                        <option value="PENDING">قيد المراجعة (PENDING)</option>
                        <option value="CONFIRMED">مؤكد وجاري التجهيز (CONFIRMED)</option>
                        <option value="SOURCING_CHINA">قيد التوريد من مصنع الصين</option>
                        <option value="IN_SEA_TRANSIT">في الشحن البحري</option>
                        <option value="OUT_FOR_DELIVERY">مع شركة التوصيل الداخلي</option>
                        <option value="DELIVERED">تم التسليم للعميل (DELIVERED)</option>
                      </select>
                    </div>
                  ))}
                  {orders.length === 0 && (
                    <div className="bg-white p-10 rounded-3xl border text-center text-xs text-slate-400 font-bold">
                      لا توجد طلبات متجر مسجلة حالياً
                    </div>
                  )}
                </div>
              )}

              {marketSubTab === 'products' && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setShowAddProduct(!showAddProduct)}
                    className="py-2.5 px-5 rounded-xl bg-navy-950 text-gold-400 font-black text-xs flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة منتج جديد من مورد متعاقد</span>
                  </button>

                  {showAddProduct && (
                    <form onSubmit={handleCreateProduct} className="bg-white p-6 rounded-3xl border border-gold-400 shadow-md space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <select
                          value={prodForm.supplierId}
                          onChange={(e) => setProdForm({ ...prodForm, supplierId: e.target.value })}
                          className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
                        >
                          {suppliers.map((s) => (
                            <option key={s.id} value={s.id}>{s.nameAr}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          required
                          placeholder="اسم المنتج بالعربية *"
                          value={prodForm.titleAr}
                          onChange={(e) => setProdForm({ ...prodForm, titleAr: e.target.value })}
                          className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold sm:col-span-2"
                        />
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <input type="number" placeholder="السعر USD" value={prodForm.basePriceUSD} onChange={(e) => setProdForm({ ...prodForm, basePriceUSD: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                        <input type="number" placeholder="أقل كمية MOQ" value={prodForm.moq} onChange={(e) => setProdForm({ ...prodForm, moq: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                        <input type="number" placeholder="مخزون مصر 🇪🇬" value={prodForm.stockEgypt} onChange={(e) => setProdForm({ ...prodForm, stockEgypt: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                        <input type="number" placeholder="مخزون السعودية 🇸🇦" value={prodForm.stockSaudi} onChange={(e) => setProdForm({ ...prodForm, stockSaudi: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                        <input type="number" placeholder="مخزون الإمارات 🇦🇪" value={prodForm.stockUAE} onChange={(e) => setProdForm({ ...prodForm, stockUAE: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <label className="cursor-pointer py-2 px-4 rounded-xl bg-slate-100 border text-xs font-bold flex items-center gap-2">
                          <Upload className="w-4 h-4" />
                          <span>{uploadingFile ? 'جاري الرفع...' : prodForm.imageUrl ? 'تم رفع الصورة ✅' : 'رفع صورة المنتج (Cloudflare R2)'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                const url = await handleUploadHelper(f);
                                if (url) setProdForm({ ...prodForm, imageUrl: url });
                              }
                            }}
                          />
                        </label>
                        <button type="submit" className="py-2.5 px-6 rounded-xl bg-gold-500 text-navy-950 font-black text-xs">
                          حفظ ونشر المنتج ➔
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {products.map((p) => (
                      <div key={p.id} className="bg-white p-5 rounded-3xl border border-slate-200 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono text-slate-400">{p.sku}</span>
                            <h4 className="text-sm font-black text-navy-950">{p.titleAr}</h4>
                            <span className="text-[11px] text-slate-500">{p.supplier?.nameAr}</span>
                          </div>
                          <span className="font-mono font-black text-sm text-navy-950 bg-gold-50 px-2.5 py-1 rounded-xl border border-gold-200">
                            ${p.basePriceUSD}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 p-2.5 rounded-2xl">
                          <div>
                            <span className="text-[10px] text-slate-400 block">🇪🇬 مخزن مصر</span>
                            <strong>{p.stockEgypt}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">🇸🇦 مخزن السعودية</span>
                            <strong>{p.stockSaudi}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">🇦🇪 مخزن الإمارات</span>
                            <strong>{p.stockUAE}</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickStockUpdate(p, p.stockEgypt + 10, p.stockSaudi + 10, p.stockUAE + 10)}
                          className="text-[11px] font-bold text-emerald-700 hover:underline"
                        >
                          + تزويد سريع للمخازن الإقليمية (+10 لكل دولة)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {marketSubTab === 'suppliers' && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setShowAddSupplier(!showAddSupplier)}
                    className="py-2.5 px-5 rounded-xl bg-navy-950 text-gold-400 font-black text-xs flex items-center gap-2"
                  >
                    <Factory className="w-4 h-4" />
                    <span>تسجيل مصنع / مورد صيني متعاقد جديد</span>
                  </button>

                  {showAddSupplier && (
                    <form onSubmit={handleCreateSupplier} className="bg-white p-5 rounded-3xl border space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input type="text" required placeholder="اسم المصنع بالعربية *" value={supForm.nameAr} onChange={(e) => setSupForm({ ...supForm, nameAr: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                        <input type="text" placeholder="المدينة (Shenzhen / Yiwu)" value={supForm.city} onChange={(e) => setSupForm({ ...supForm, city: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                        <input type="text" placeholder="التخصص الصناعي" value={supForm.specialtyAr} onChange={(e) => setSupForm({ ...supForm, specialtyAr: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                      </div>
                      <button type="submit" className="py-2 px-5 rounded-xl bg-gold-500 text-navy-950 font-black text-xs">
                        اعتماد المورد
                      </button>
                    </form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {suppliers.map((s) => (
                      <div key={s.id} className="bg-white p-5 rounded-3xl border border-slate-200 space-y-1.5">
                        <span className="text-[10px] font-mono text-gold-600 font-bold">{s.code} • {s.city}</span>
                        <h4 className="font-black text-sm text-navy-950">{s.nameAr}</h4>
                        <p className="text-xs text-slate-500">{s.specialtyAr}</p>
                        <span className="inline-block text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md">
                          {s.contractBadge}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===================================================================== */}
          {/* MODULE 6: DOMESTIC LAST-MILE COURIERS HUB */}
          {/* ===================================================================== */}
          {activeModule === 'couriers' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-black text-navy-950">شبكة شركات الشحن والتوصيل الداخلي ({couriers.length})</h1>
                <button
                  type="button"
                  onClick={() => setShowAddCourier(!showAddCourier)}
                  className="py-2.5 px-4 rounded-xl bg-navy-950 text-gold-400 font-black text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>ربط شركة شحن داخلي جديدة</span>
                </button>
              </div>

              {showAddCourier && (
                <form onSubmit={handleCreateCourier} className="bg-white p-6 rounded-3xl border space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input type="text" required placeholder="اسم شركة التوصيل *" value={courierForm.nameAr} onChange={(e) => setCourierForm({ ...courierForm, nameAr: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                    <select value={courierForm.countryCode} onChange={(e) => setCourierForm({ ...courierForm, countryCode: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold">
                      <option value="EG">🇪🇬 مصر</option>
                      <option value="SA">🇸🇦 السعودية</option>
                      <option value="AE">🇦🇪 الإمارات</option>
                    </select>
                    <input type="number" step="0.5" placeholder="رسوم أساسية USD" value={courierForm.baseFeeUSD} onChange={(e) => setCourierForm({ ...courierForm, baseFeeUSD: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                    <input type="text" placeholder="رابط التتبع مع {AWB}" value={courierForm.trackingUrlTemplate} onChange={(e) => setCourierForm({ ...courierForm, trackingUrlTemplate: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-mono" />
                  </div>
                  <button type="submit" className="py-2 px-5 rounded-xl bg-gold-500 text-navy-950 font-black text-xs">
                    حفظ وتفعيل الشركة
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {couriers.map((c) => (
                  <div key={c.id} className="bg-white p-5 rounded-3xl border border-slate-200 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-navy-950 text-gold-400 text-[10px] font-black">{c.countryCode}</span>
                        <h4 className="text-sm font-black text-navy-950">{c.nameAr}</h4>
                      </div>
                      <p className="text-xs text-slate-500">{c.coverageZones}</p>
                      <span className="text-[11px] font-mono text-slate-600 block">
                        أساسي: ${c.baseFeeUSD} | للكيلو: ${c.ratePerKgUSD} | للـ CBM: ${c.ratePerCbmUSD} • الربط: {c.apiAdapterType}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/couriers', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
                        });
                        loadAllERPData(role);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                        c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {c.isActive ? 'نشط' : 'متوقف'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* MODULE 7: FINANCE & BANK RECEIPT APPROVALS */}
          {/* ===================================================================== */}
          {activeModule === 'finance' && (
            <div className="space-y-6">
              <h1 className="text-xl font-black text-navy-950">الإدارة المالية واعتماد إيصالات التحويل و Paymob</h1>

              <div className="space-y-3">
                {transactions.map((tx) => (
                  <div key={tx.id} className="bg-white p-5 rounded-3xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <span className="font-mono font-black text-sm text-navy-950">{tx.transactionRef}</span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-xs font-bold">{tx.gateway}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            tx.status === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : tx.status === 'UNDER_REVIEW'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        المبلغ: <strong>${tx.amountUSD} USD</strong> ({tx.amountLocal?.toLocaleString()} {tx.currency}) • العميل: {tx.user?.name || 'عميل'}
                        {tx.shipment && ` • شحنة: ${tx.shipment.trackingNumber}`}
                        {tx.productOrder && ` • طلب متجر: ${tx.productOrder.orderNumber}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      {tx.receiptUrl && (
                        <button
                          type="button"
                          onClick={() => setReceiptPreviewUrl(tx.receiptUrl)}
                          className="py-2 px-3 rounded-xl bg-slate-100 text-navy-950 text-xs font-bold flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>معاينة الإيصال</span>
                        </button>
                      )}

                      {tx.status === 'UNDER_REVIEW' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleReviewTransaction(tx.id, 'APPROVE')}
                            className="py-2 px-4 rounded-xl bg-emerald-600 text-white text-xs font-black"
                          >
                            اعتماد وقيد الرصيد ✓
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewTransaction(tx.id, 'REJECT')}
                            className="py-2 px-3 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-bold"
                          >
                            رفض
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {transactions.length === 0 && (
                  <div className="bg-white p-10 rounded-3xl border text-center text-xs text-slate-400 font-bold">
                    لا توجد معاملات أو إيصالات مرفوعة حالياً
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* MODULE 8: BAILEYS WHATSAPP QR + PAYMOB TOGGLE + SYSTEM SETTINGS */}
          {/* ===================================================================== */}
          {activeModule === 'whatsapp_settings' && role === 'ADMIN' && (
            <div className="space-y-8">
              {/* PANEL A: SELF-HOSTED BAILEYS WHATSAPP QR ENGINE */}
              <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 border border-gold-500/40 shadow-2xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-navy-800 pb-4">
                  <div>
                    <span className="text-xs font-black text-emerald-400 flex items-center gap-1.5">
                      <QrCode className="w-4 h-4" />
                      {tx(
                        'محرك واتساب الذاتي المجاني المدمج (Baileys Self-Service Pairing)',
                        'Embedded Free Self-Service WhatsApp Engine (Baileys)'
                      )}
                    </span>
                    <h2 className="text-xl font-black mt-1">
                      {tx(
                        'ربط رقم واتساب الشركة بمسح الـ QR Code مباشرة',
                        'Pair Company WhatsApp Number via Live QR Code'
                      )}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {lang === 'ar'
                        ? whatsappState?.lastEvent || 'جاهز للاقتران'
                        : whatsappState?.status === 'CONNECTED'
                        ? `Connected (${whatsappState.connectedPhone}) — Ready for automated dispatch`
                        : whatsappState?.status === 'QR_READY'
                        ? 'QR Code Ready! Open WhatsApp ➔ Linked Devices ➔ Scan QR'
                        : whatsappState?.status === 'CONNECTING'
                        ? 'Connecting to WhatsApp servers & generating QR...'
                        : 'Ready to start pairing'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                        whatsappState?.status === 'CONNECTED'
                          ? 'bg-emerald-500 text-navy-950'
                          : whatsappState?.status === 'QR_READY'
                          ? 'bg-gold-500 text-navy-950 animate-pulse'
                          : 'bg-navy-800 text-slate-300'
                      }`}
                    >
                      {whatsappState?.status === 'CONNECTED'
                        ? tx(`متصل 🟢 (${whatsappState.connectedPhone})`, `Connected 🟢 (${whatsappState.connectedPhone})`)
                        : whatsappState?.status === 'QR_READY'
                        ? tx('امسح الـ QR الآن 🟡', 'Scan QR Now 🟡')
                        : whatsappState?.status === 'CONNECTING'
                        ? tx('جاري الاتصال... ⏳', 'Connecting... ⏳')
                        : tx('غير مقترن 🔴', 'Unpaired 🔴')}
                    </span>

                    <button
                      type="button"
                      disabled={waLoading}
                      onClick={() => handleWhatsAppAction('GENERATE_QR')}
                      className="py-2.5 px-4 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 font-black text-xs shadow"
                    >
                      {waLoading
                        ? tx('جاري الاتصال...', 'Connecting...')
                        : tx('توليد / تحديث QR Code', 'Generate / Refresh QR Code')}
                    </button>

                    {whatsappState?.status !== 'DISCONNECTED' && (
                      <button
                        type="button"
                        onClick={() => handleWhatsAppAction('DISCONNECT')}
                        className="p-2.5 rounded-xl bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-800"
                        title={tx('فصل الهاتف', 'Disconnect Session')}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Live QR Display Box */}
                  <div className="lg:col-span-5 flex flex-col items-center justify-center bg-navy-900/90 border border-navy-800 rounded-3xl p-6 min-h-[275px] text-center">
                    {whatsappState?.qrDataUrl ? (
                      <div className="space-y-3">
                        <img
                          src={whatsappState.qrDataUrl}
                          alt="WhatsApp Pairing QR"
                          className="w-56 h-56 rounded-2xl mx-auto border-4 border-gold-400 shadow-2xl bg-white p-2"
                        />
                        <p className="text-xs text-gold-300 font-bold">
                          {tx(
                            'افتح واتساب على هاتف الشركة ➔ الأجهزة المرتبطة ➔ ربط جهاز',
                            'Open WhatsApp on company phone ➔ Linked Devices ➔ Link a Device'
                          )}
                        </p>
                      </div>
                    ) : whatsappState?.status === 'CONNECTED' ? (
                      <div className="space-y-2">
                        <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
                        <h4 className="font-black text-base text-white">
                          {tx('هاتف الشركة متصل ويعمل تلقائياً!', 'Company WhatsApp Paired & Active!')}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {tx(
                            `إجمالي الرسائل المرسلة تلقائياً في هذه الجلسة: ${whatsappState.sentCount}`,
                            `Automated messages dispatched this session: ${whatsappState.sentCount}`
                          )}
                        </p>
                      </div>
                    ) : whatsappState?.status === 'CONNECTING' || waLoading ? (
                      <div className="space-y-3 text-gold-300">
                        <RefreshCw className="w-10 h-10 mx-auto animate-spin text-gold-400" />
                        <p className="text-xs font-bold">
                          {tx(
                            'جاري الاتصال بخوادم واتساب وتوليد رمز الـ QR المباشر...',
                            'Connecting to WhatsApp servers & generating live QR Code...'
                          )}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 text-slate-400">
                        <QrCode className="w-12 h-12 mx-auto text-gold-400/60" />
                        <p className="text-xs font-bold">
                          {tx(
                            'اضغط «توليد / تحديث QR Code» بالأعلى لعرض رمز الربط المباشر',
                            'Click "Generate / Refresh QR Code" above to start live pairing'
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Test Message Dispatcher & Recent Logs (Unclipped Full-Width Inputs) */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="bg-navy-900/80 p-5 rounded-2xl border border-navy-800 space-y-3">
                      <span className="text-xs font-black text-gold-400 block">
                        {tx(
                          'اختبار إرسال رسالة فورية من رقم الشركة:',
                          'Send Instant Test Message from Company Number:'
                        )}
                      </span>
                      <div className="grid grid-cols-1 gap-2.5">
                        <div>
                          <label className="text-[11px] text-slate-400 font-bold block mb-1">
                            {tx('رقم واتساب المستلم (مع كود الدولة)', 'Recipient WhatsApp Number')}
                          </label>
                          <input
                            type="tel"
                            dir="ltr"
                            placeholder="+201012345678"
                            value={testWaPhone}
                            onChange={(e) => setTestWaPhone(e.target.value)}
                            className="w-full p-2.5 rounded-xl bg-navy-950 border border-navy-700 focus:border-gold-400 outline-none text-xs font-mono text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 font-bold block mb-1">
                            {tx('نص الرسالة التجريبية', 'Test Message Content')}
                          </label>
                          <input
                            type="text"
                            value={testWaMsg}
                            onChange={(e) => setTestWaMsg(e.target.value)}
                            className="w-full p-2.5 rounded-xl bg-navy-950 border border-navy-700 focus:border-gold-400 outline-none text-xs text-white"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={waLoading}
                        onClick={() => handleWhatsAppAction('SEND_MESSAGE')}
                        className="py-2.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-black text-xs flex items-center gap-1.5 transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{tx('إرسال رسالة اختبار الآن', 'Send Test Message Now')}</span>
                      </button>
                    </div>

                    {whatsappState?.recentLogs?.length > 0 && (
                      <div className="bg-navy-900/60 p-3.5 rounded-2xl border border-navy-800 space-y-1.5 max-h-36 overflow-y-auto text-[11px]">
                        <span className="text-slate-400 font-bold block">آخر الإشعارات الصادرة:</span>
                        {whatsappState.recentLogs.map((l: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between text-slate-300 border-b border-navy-800/60 pb-1">
                            <span className="truncate max-w-xs">{l.to}: {l.preview}</span>
                            <span className="font-mono text-[10px] text-gold-400">{l.status}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* PANEL B: PAYMOB VISIBILITY MASTER TOGGLE & CREDENTIALS */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
                  <div>
                    <span className="text-xs font-black text-emerald-600">
                      {tx('بوابة الدفع الإلكتروني والتحويلات البنكية', 'Online Payment Gateway & Bank Transfers')}
                    </span>
                    <h2 className="text-xl font-black text-navy-950">
                      {tx('التحكم في إظهار وتفعيل بوابة Paymob للعملاء', 'Paymob Visibility & Live Gateway Control')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {tx(
                        'عند الإيقاف، يختفي خيار Paymob فوراً من المتجر وبوابة العميل ويبقى التحويل البنكي وإنستاباي فقط.',
                        'When turned off, Paymob is hidden immediately across the Marketplace & Portal, leaving Bank Transfer & InstaPay.'
                      )}
                    </p>
                  </div>

                  {/* Instant Master Switch */}
                  <button
                    type="button"
                    onClick={() => {
                      const nextVal = settings.paymob_enabled === 'true' ? 'false' : 'true';
                      setSettings({ ...settings, paymob_enabled: nextVal });
                      handleSaveSettings({ paymob_enabled: nextVal });
                    }}
                    className={`py-3 px-6 rounded-2xl font-black text-xs shadow-lg transition flex items-center gap-2.5 ${
                      settings.paymob_enabled === 'true'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                    <span>
                      {settings.paymob_enabled === 'true'
                        ? tx(
                            'بوابة Paymob مفعّلة وظاهرة للعملاء (اضغط للإخفاء)',
                            'Paymob is Visible to Clients (Click to Hide)'
                          )
                        : tx(
                            'بوابة Paymob مخفية حالياً (اضغط للتفعيل والإظهار)',
                            'Paymob is Hidden (Click to Enable & Show)'
                          )}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {tx('وضع البوابة (TEST / LIVE)', 'Gateway Mode (TEST / LIVE)')}
                    </label>
                    <select
                      value={settings.paymob_mode || 'TEST'}
                      onChange={(e) => setSettings({ ...settings, paymob_mode: e.target.value })}
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-bold"
                    >
                      <option value="TEST">{tx('وضع الاختبار والمحاكاة (TEST)', 'Sandbox / Simulation Mode (TEST)')}</option>
                      <option value="LIVE">{tx('الوضع الحي الفعلي (LIVE)', 'Live Production Mode (LIVE)')}</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {tx('النطاق الإقليمي لـ Paymob', 'Paymob Regional Endpoint')}
                    </label>
                    <select
                      value={settings.paymob_region || 'EG'}
                      onChange={(e) => setSettings({ ...settings, paymob_region: e.target.value })}
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-bold"
                    >
                      <option value="EG">🇪🇬 Paymob Egypt (accept.paymob.com)</option>
                      <option value="SA">🇸🇦 Paymob Saudi (ksa.paymob.com)</option>
                      <option value="AE">🇦🇪 Paymob UAE (uae.paymob.com)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Integration ID</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settings.paymob_integration_id || ''}
                      onChange={(e) => setSettings({ ...settings, paymob_integration_id: e.target.value })}
                      placeholder="4829101"
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Paymob Public Key / Iframe ID</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settings.paymob_public_key || settings.paymob_iframe_id || ''}
                      onChange={(e) =>
                        setSettings({ ...settings, paymob_public_key: e.target.value, paymob_iframe_id: e.target.value })
                      }
                      placeholder="Public Key / Iframe ID"
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Paymob Secret / API Key</label>
                    <input
                      type="password"
                      dir="ltr"
                      value={settings.paymob_secret_key || settings.paymob_api_key || ''}
                      onChange={(e) =>
                        setSettings({ ...settings, paymob_secret_key: e.target.value, paymob_api_key: e.target.value })
                      }
                      placeholder="Secret Key / API Key"
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">HMAC Secret (Webhook)</label>
                    <input
                      type="password"
                      dir="ltr"
                      value={settings.paymob_hmac_secret || ''}
                      onChange={(e) => setSettings({ ...settings, paymob_hmac_secret: e.target.value })}
                      placeholder="HMAC Secret"
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-mono"
                    />
                  </div>
                </div>

                {/* Regional Exchange Rates & Bank Info */}
                <div className="pt-4 border-t grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {tx('سعر الدولار مقابل الجنيه (EGP)', 'USD to EGP Rate')}
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={settings.rate_usd_to_egp || '50.25'}
                      onChange={(e) => setSettings({ ...settings, rate_usd_to_egp: e.target.value })}
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-black ltr-num"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {tx('سعر الدولار مقابل الريال (SAR)', 'USD to SAR Rate')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={settings.rate_usd_to_sar || '3.75'}
                      onChange={(e) => setSettings({ ...settings, rate_usd_to_sar: e.target.value })}
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-black ltr-num"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {tx('سعر الدولار مقابل الدرهم (AED)', 'USD to AED Rate')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={settings.rate_usd_to_aed || '3.67'}
                      onChange={(e) => setSettings({ ...settings, rate_usd_to_aed: e.target.value })}
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-black ltr-num"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {tx('عنوان إنستاباي الرسمي', 'Official InstaPay Handle')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settings.instapay_address || ''}
                      onChange={(e) => setSettings({ ...settings, instapay_address: e.target.value })}
                      className="w-full p-2.5 rounded-xl border bg-slate-50 font-mono font-bold"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => handleSaveSettings()}
                  className="py-3 px-7 rounded-2xl bg-navy-950 hover:bg-navy-900 text-gold-400 font-black text-xs shadow-lg"
                >
                  {savingSettings
                    ? tx('جاري حفظ الإعدادات...', 'Saving Settings...')
                    : tx('حفظ كافة إعدادات الدفع والعملات والمستودعات', 'Save All Payment & Currency Settings')}
                </button>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* MODULE 9: STAFF RBAC, CLIENTS & IMMUTABLE AUDIT LOGS */}
          {/* ===================================================================== */}
          {activeModule === 'staff_audit' && role === 'ADMIN' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black text-navy-950">إدارة الموظفين والصلاحيات والعملاء ({users.length})</h2>
                  <button
                    type="button"
                    onClick={() => setShowAddStaff(!showAddStaff)}
                    className="py-2.5 px-5 rounded-xl bg-navy-950 text-gold-400 font-black text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة موظف جديد بصلاحية مخصصة</span>
                  </button>
                </div>

                {showAddStaff && (
                  <form onSubmit={handleCreateStaff} className="bg-white p-6 rounded-3xl border space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      <input type="text" required placeholder="الاسم الكامل *" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold" />
                      <input type="email" required placeholder="البريد الوظيفي *" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-mono" />
                      <input type="tel" placeholder="الهاتف" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs" />
                      <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs font-black">
                        <option value="OPERATIONS">مسؤول العمليات والمخازن</option>
                        <option value="PRICING">مسؤول التسعير والعروض</option>
                        <option value="FINANCE">مسؤول الحسابات والمالية</option>
                        <option value="ADMIN">مدير عام (كامل الصلاحيات)</option>
                      </select>
                      <input type="password" required placeholder="كلمة المرور *" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="p-2.5 rounded-xl border bg-slate-50 text-xs" />
                    </div>
                    <button type="submit" className="py-2 px-6 rounded-xl bg-gold-500 text-navy-950 font-black text-xs">
                      إنشاء وتفعيل حساب الموظف
                    </button>
                  </form>
                )}

                <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
                  <div className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <div key={u.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                            <strong className="text-sm text-navy-950">{u.name}</strong>
                            <span className="px-2 py-0.5 rounded bg-navy-950 text-gold-400 font-mono text-[10px] font-bold">
                              {u.role}
                            </span>
                            {u.shippingMark && (
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-mono text-[10px]">
                                {u.shippingMark}
                              </span>
                            )}
                          </div>
                          <span className="text-slate-500">{u.email} • {u.phone}</span>
                        </div>

                        {u.role !== 'ADMIN' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch('/api/users', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ id: u.id, isBlocked: !u.isBlocked }),
                              });
                              toast(u.isBlocked ? 'تم فك الحظر عن الحساب' : 'تم حظر الحساب بنجاح', u.name, 'info');
                              loadAllERPData(role);
                            }}
                            className={`py-1.5 px-3 rounded-xl font-bold flex items-center gap-1 ${
                              u.isBlocked ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>{u.isBlocked ? 'تفعيل الحساب' : 'حظر'}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Immutable Audit Trail */}
              <div className="bg-navy-950 text-white rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-gold-400 font-black text-sm">
                  <Activity className="w-4 h-4" />
                  <span>
                    {tx(
                      `سجل الرقابة الإداري والحركات الحساسة (Audit Trail - آخر ${auditLogs.length} حركات)`,
                      `Immutable Administrative Audit Trail (Last ${auditLogs.length} events)`
                    )}
                  </span>
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1 text-xs">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-3 rounded-2xl bg-navy-900 border border-navy-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] text-gold-400 ml-2">[{log.action}]</span>
                        <span className="font-bold text-slate-100">{log.summaryAr}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">
                        {log.actorName} ({log.actorRole}) • {new Date(log.createdAt).toLocaleString('ar-EG')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 🛠️ OPERATIONAL MODALS (PRICING, STAGE, DOMESTIC DISPATCH, DOCS, BATCH - z-[90]) */}
      {/* ========================================================================= */}
      {pricingQuote && (
        <div className="fixed inset-0 z-[90] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handlePriceQuoteSubmit} className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-navy-950">
              {tx('تسعير طلب الشحن', 'Price Quote Request')} <span className="ltr-num">{pricingQuote.requestNumber}</span>
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><label className="font-bold block mb-1">{tx('النولون البحري (USD)', 'Ocean Freight (USD)')}</label><input type="number" value={priceForm.seaFreight} onChange={(e) => setPriceForm({ ...priceForm, seaFreight: e.target.value })} className="w-full p-2.5 border rounded-xl font-bold ltr-num" /></div>
              <div><label className="font-bold block mb-1">{tx('مصاريف الصين (USD)', 'Origin Charges (USD)')}</label><input type="number" value={priceForm.originCharges} onChange={(e) => setPriceForm({ ...priceForm, originCharges: e.target.value })} className="w-full p-2.5 border rounded-xl font-bold ltr-num" /></div>
              <div><label className="font-bold block mb-1">{tx('مصاريف الميناء (USD)', 'Port Charges (USD)')}</label><input type="number" value={priceForm.destCharges} onChange={(e) => setPriceForm({ ...priceForm, destCharges: e.target.value })} className="w-full p-2.5 border rounded-xl font-bold ltr-num" /></div>
              <div><label className="font-bold block mb-1">{tx('التوصيل الداخلي (USD)', 'Inland Delivery (USD)')}</label><input type="number" value={priceForm.domesticCost} onChange={(e) => setPriceForm({ ...priceForm, domesticCost: e.target.value })} className="w-full p-2.5 border rounded-xl font-bold ltr-num" /></div>
            </div>
            <div>
              <label className="font-bold text-xs block mb-1">{tx('ملاحظات العرض الرسمية', 'Quotation Terms & Notes')}</label>
              <input type="text" placeholder={tx('ملاحظات العرض', 'Terms & inclusions')} value={priceForm.notes} onChange={(e) => setPriceForm({ ...priceForm, notes: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPricingQuote(null)} className="py-2 px-4 rounded-xl bg-slate-100 text-xs font-bold">{tx('إلغاء', 'Cancel')}</button>
              <button type="submit" className="py-2 px-6 rounded-xl bg-navy-950 text-gold-400 text-xs font-black">{tx('اعتماد وإرسال للعميل', 'Approve & Send to Client')}</button>
            </div>
          </form>
        </div>
      )}

      {stageShipment && (() => {
        const modalGov = evaluateStageGovernance(
          stageShipment,
          stageForm.stageIndex,
          {
            containerNumber: stageForm.containerNumber,
            vesselName: stageForm.vesselName,
            billOfLading: stageForm.billOfLading,
            acidNumber: stageForm.acidNumber,
            scanVerified: stageForm.scanVerified,
            adminOverride: stageForm.adminOverride,
            financialOverride: stageForm.adminOverride,
            overrideReason: stageForm.overrideReason,
          },
          role
        );
        return (
        <div className="fixed inset-0 z-[90] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleStageUpdateSubmit} className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-navy-950">
                {tx('تحديث المرحلة المحكوم', 'Governed Milestone Update')} • <span className="ltr-num">{stageShipment.trackingNumber}</span>
              </h3>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${modalGov.allowed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                {modalGov.allowed ? tx('مستوفٍ للحوكمة ✓', 'Gates Passed ✓') : tx('قفل الحوكمة نشط ⛔', 'Gate Locked ⛔')}
              </span>
            </div>

            {!modalGov.allowed && (
              <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-900 font-bold space-y-1">
                {(lang === 'ar' ? modalGov.blockersAr : modalGov.blockersEn).map((b, i) => (
                  <div key={i}>⛔ {b}</div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{tx('اختر المرحلة الجديدة (1 - 11)', 'Target Stage (1 - 11)')}</label>
              <select
                value={stageForm.stageIndex}
                onChange={(e) => setStageForm({ ...stageForm, stageIndex: parseInt(e.target.value) })}
                className="w-full p-3 border rounded-xl text-xs font-black bg-slate-50"
              >
                {SHIPPING_STAGES.map((st) => (
                  <option key={st.index} value={st.index}>
                    {st.index}. {lang === 'ar' ? st.titleAr : st.titleEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-600 block mb-1">{tx('رقم الحاوية', 'Container No.')}</label>
                <input type="text" dir="ltr" placeholder="MSCU8829104" value={stageForm.containerNumber} onChange={(e) => setStageForm({ ...stageForm, containerNumber: e.target.value })} className="w-full p-2.5 border rounded-xl font-mono" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">{tx('اسم السفينة', 'Vessel Name')}</label>
                <input type="text" dir="ltr" placeholder="COSCO GEMINI" value={stageForm.vesselName} onChange={(e) => setStageForm({ ...stageForm, vesselName: e.target.value })} className="w-full p-2.5 border rounded-xl" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">{tx('بوليصة الشحن B/L', 'Bill of Lading (B/L)')}</label>
                <input type="text" dir="ltr" placeholder="COSU6391827" value={stageForm.billOfLading} onChange={(e) => setStageForm({ ...stageForm, billOfLading: e.target.value })} className="w-full p-2.5 border rounded-xl font-mono" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">{tx('رقم ACID / فسح', 'ACID / Customs Ref')}</label>
                <input type="text" dir="ltr" placeholder="2026-9812..." value={stageForm.acidNumber} onChange={(e) => setStageForm({ ...stageForm, acidNumber: e.target.value })} className="w-full p-2.5 border rounded-xl font-mono" />
              </div>
            </div>
            <div>
              <label className="font-bold text-xs text-slate-600 block mb-1">{tx('الموقع الجغرافي الحالي', 'Current Geographical Location')}</label>
              <input type="text" placeholder={tx('مثال: ميناء العين السخنة / البحر الأحمر', 'e.g. Red Sea / Ain Sokhna Port')} value={stageForm.location} onChange={(e) => setStageForm({ ...stageForm, location: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs" />
            </div>
            <div>
              <label className="font-bold text-xs text-slate-600 block mb-1">{tx('ملاحظة العمليات (تُرسل للعميل عبر واتساب)', 'Operations Note (Sent to Client via WhatsApp)')}</label>
              <input type="text" placeholder={tx('ملاحظة تظهر للعميل وتُرسل عبر واتساب', 'Visible in portal & WhatsApp alert')} value={stageForm.notes} onChange={(e) => setStageForm({ ...stageForm, notes: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs" />
            </div>

            {!modalGov.allowed && role === 'ADMIN' && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 space-y-2 text-xs">
                <label className="flex items-center gap-2 font-black text-amber-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stageForm.adminOverride}
                    onChange={(e) => setStageForm({ ...stageForm, adminOverride: e.target.checked })}
                    className="w-4 h-4 accent-navy-950"
                  />
                  <span>{tx('تفويض المدير العام لتجاوز قفل الحوكمة (مع تسجيل السبب رقابياً)', 'Super Admin Governance Override (Audit Logged)')}</span>
                </label>
                {stageForm.adminOverride && (
                  <input
                    type="text"
                    required
                    value={stageForm.overrideReason}
                    onChange={(e) => setStageForm({ ...stageForm, overrideReason: e.target.value })}
                    placeholder={tx('سبب التفويض الرقابي الإلزامي...', 'Mandatory audit override reason...')}
                    className="w-full p-2 rounded-xl border border-amber-400 bg-white font-bold"
                  />
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStageShipment(null)} className="py-2 px-4 rounded-xl bg-slate-100 text-xs font-bold">{tx('إلغاء', 'Cancel')}</button>
              <button type="submit" disabled={!modalGov.allowed} className="py-2 px-6 rounded-xl bg-navy-950 text-gold-400 text-xs font-black disabled:opacity-40">{tx('تحديث وإشعار العميل', 'Save & Notify Client')}</button>
            </div>
          </form>
        </div>
        );
      })()}

      {dispatchShipment && (
        <div className="fixed inset-0 z-[90] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleDomesticDispatchSubmit} className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-navy-950">
              {tx('إسناد شركة الشحن الداخلي', 'Assign Domestic Last-Mile Courier')} • <span className="ltr-num">{dispatchShipment.trackingNumber}</span>
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{tx('شركة التوصيل الداخلي المعتمدة', 'Domestic Courier Partner')}</label>
              <select
                value={dispatchForm.domesticCourierId}
                onChange={(e) => setDispatchForm({ ...dispatchForm, domesticCourierId: e.target.value })}
                className="w-full p-3 border rounded-xl text-xs font-black bg-slate-50"
              >
                {couriers.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.countryCode}] {lang === 'ar' ? c.nameAr : c.nameEn || c.nameAr}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-600 block mb-1">{tx('رقم بوليصة التوصيل AWB *', 'Courier Waybill (AWB) *')}</label>
                <input type="text" dir="ltr" required placeholder="AWB-992018" value={dispatchForm.domesticAwb} onChange={(e) => setDispatchForm({ ...dispatchForm, domesticAwb: e.target.value })} className="w-full p-2.5 border rounded-xl font-mono font-bold" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">{tx('تكلفة التوصيل الداخلي (USD)', 'Domestic Delivery Fee (USD)')}</label>
                <input type="number" dir="ltr" placeholder="45" value={dispatchForm.deliveryCostUSD} onChange={(e) => setDispatchForm({ ...dispatchForm, deliveryCostUSD: e.target.value })} className="w-full p-2.5 border rounded-xl font-bold ltr-num" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">{tx('اسم السائق / المندوب', 'Driver / Courier Rep Name')}</label>
                <input type="text" placeholder={tx('اختياري', 'Optional')} value={dispatchForm.domesticDriverName} onChange={(e) => setDispatchForm({ ...dispatchForm, domesticDriverName: e.target.value })} className="w-full p-2.5 border rounded-xl" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">{tx('هاتف السائق', 'Driver Mobile')}</label>
                <input type="tel" dir="ltr" placeholder="+2010..." value={dispatchForm.domesticDriverPhone} onChange={(e) => setDispatchForm({ ...dispatchForm, domesticDriverPhone: e.target.value })} className="w-full p-2.5 border rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDispatchShipment(null)} className="py-2 px-4 rounded-xl bg-slate-100 text-xs font-bold">{tx('إلغاء', 'Cancel')}</button>
              <button type="submit" className="py-2 px-6 rounded-xl bg-amber-500 text-navy-950 text-xs font-black">{tx('اعتماد البوليصة الداخلية', 'Confirm Domestic Dispatch')}</button>
            </div>
          </form>
        </div>
      )}

      {docShipment && (
        <div className="fixed inset-0 z-[90] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleDocSave} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-navy-950">
              {tx('رفع مستند أو صور فحص', 'Attach Document / Inspection Photo')} • <span className="ltr-num">{docShipment.trackingNumber}</span>
            </h3>
            <input type="text" required placeholder={tx('عنوان المستند (مثل: بوليصة الشحن B/L)', 'Document Title (e.g. Bill of Lading)')} value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs font-bold" />
            <select value={docForm.docType} onChange={(e) => setDocForm({ ...docForm, docType: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs font-bold">
              <option value="BL">{tx('بوليصة الشحن البحري (B/L)', 'Ocean Bill of Lading (B/L)')}</option>
              <option value="INSPECTION_PHOTO">{tx('صور فحص الكراتين بالصين', 'China Hub Inspection Photos')}</option>
              <option value="INVOICE">{tx('فاتورة تجارية / Packing List', 'Commercial Invoice / Packing List')}</option>
              <option value="CUSTOMS_RELEASE">{tx('إذن إفراج جمركي', 'Customs Release Certificate')}</option>
            </select>
            <label className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-gold-500 bg-gold-50/40 text-center cursor-pointer block text-xs font-bold">
              <span>{uploadingFile ? tx('جاري الرفع للسحابة...', 'Uploading...') : docForm.fileUrl ? tx('تم رفع الملف بنجاح ✅', 'File Ready ✅') : tx('اضغط لاختيار الملف (PDF أو صورة)', 'Click to Select File (PDF or Image)')}</span>
              <input
                type="file"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const url = await handleUploadHelper(f);
                    if (url) setDocForm({ ...docForm, fileUrl: url, title: docForm.title || f.name });
                  }
                }}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDocShipment(null)} className="py-2 px-4 rounded-xl bg-slate-100 text-xs font-bold">{tx('إلغاء', 'Cancel')}</button>
              <button type="submit" disabled={!docForm.fileUrl} className="py-2 px-6 rounded-xl bg-navy-950 text-gold-400 text-xs font-black disabled:opacity-40">{tx('حفظ المستند', 'Save Document')}</button>
            </div>
          </form>
        </div>
      )}

      {batchContainerModal && (
        <div className="fixed inset-0 z-[90] bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleBatchContainerAdvance} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-navy-950">
              {tx('تحديث جماعي للحاوية الأم', 'Batch Update Master Container')} <span className="ltr-num">{batchContainerModal.containerCode}</span>
            </h3>
            <select value={batchStageIndex} onChange={(e) => setBatchStageIndex(parseInt(e.target.value))} className="w-full p-3 border rounded-xl text-xs font-black">
              {SHIPPING_STAGES.map((st) => (
                <option key={st.index} value={st.index}>{st.index}. {lang === 'ar' ? st.titleAr : st.titleEn}</option>
              ))}
            </select>
            <input type="text" placeholder={tx('ملاحظة موحدة لجميع شحنات التجار داخل الحاوية', 'Unified note sent to all consolidated merchants')} value={batchNotes} onChange={(e) => setBatchNotes(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBatchContainerModal(null)} className="py-2 px-4 rounded-xl bg-slate-100 text-xs font-bold">{tx('إلغاء', 'Cancel')}</button>
              <button type="submit" className="py-2 px-6 rounded-xl bg-gold-500 text-navy-950 text-xs font-black">{tx('تنفيذ التحديث الجماعي', 'Execute Batch Update')}</button>
            </div>
          </form>
        </div>
      )}

      {receiptPreviewUrl && (
        <div onClick={() => setReceiptPreviewUrl(null)} className="fixed inset-0 z-[90] bg-navy-950/90 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-4 max-w-xl w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <span className="font-black text-xs text-navy-950">{tx('معاينة مستند / إيصال السداد', 'Payment Receipt Preview')}</span>
              <button type="button" onClick={() => setReceiptPreviewUrl(null)} className="p-1"><X className="w-4 h-4" /></button>
            </div>
            <img src={receiptPreviewUrl} alt="Receipt" className="max-h-[70vh] mx-auto rounded-xl object-contain" />
          </div>
        </div>
      )}
      {/* Global Command Palette (Ctrl + K) */}
      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        shipments={shipments}
        quotes={quotes}
        onNavigateModule={(m) => setActiveModule(m)}
        onExportCSV={handleExportCSV}
      />

      {/* Industrial 4x6 Thermal Code128 + QR Label Modal */}
      {barcodeLabelShipment && (
        <ThermalBarcodeLabelModal
          open={Boolean(barcodeLabelShipment)}
          onClose={() => setBarcodeLabelShipment(null)}
          code={barcodeLabelShipment.trackingNumber}
          secondaryMark={barcodeLabelShipment.containerNumber || 'VISION-LCL'}
          consigneeName={barcodeLabelShipment.clientName || 'VISION IMPORTER'}
          originText={`${barcodeLabelShipment.supplierCity || 'YIWU'}, CHINA`}
          destinationText={barcodeLabelShipment.destinationPort || 'DEST PORT'}
          cargoSummary={barcodeLabelShipment.cargoDescription || barcodeLabelShipment.shippingType}
          weightText={barcodeLabelShipment.grossWeightKg ? `${barcodeLabelShipment.grossWeightKg} KG` : '-'}
          cbmText={barcodeLabelShipment.volumeCBM ? `${barcodeLabelShipment.volumeCBM} CBM` : '-'}
        />
      )}
    </div>
  );
}
