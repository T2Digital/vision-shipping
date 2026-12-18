'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'ar' | 'en' | 'zh';

export const DICTIONARY: Record<Language, Record<string, string>> = {
  ar: {
    // Top & Nav
    directLine: 'خط التجارة والملاحة المباشر: الصين 🇨🇳 ➔ مصر • السعودية • الإمارات',
    customerSupport: 'خدمة العملاء: +20 100 000 0001',
    brandName: 'VISION SHIPPING',
    brandTagline: 'التجارة والشحن البحري • الصين ➔ الشرق الأوسط',
    navHome: 'الرئيسية',
    navMarket: 'متجر المصانع',
    navQuote: 'طلب عرض سعر',
    navTrack: 'تتبع شحنتك',
    navPortal: 'بوابة العميل',
    navAdmin: 'لوحة الإدارة',
    navLogin: 'دخول',
    navLogout: 'خروج',
    navStaff: 'فريق العمل',
    notifications: 'التنبيهات والإشعارات',
    markAllRead: 'تعيين الكل كمقروء',
    noNotifications: 'لا توجد تنبيهات جديدة',

    // Hero
    heroTitle1: 'شحنتك من الصين..',
    heroTitle2: 'معانا أسهل',
    heroSub: 'فيجن للشحن البحري: احسب شحنتك، تابع مسارها خطوة بخطوة عبر 11 مرحلة، واستلمها من الميناء أو واصلة لحد باب مخزنك.',
    trackInputPlaceholder: 'أدخل رقم الشحنة (مثال: VS-2026-1001)',
    trackBtn: 'تتبع',
    trySample: 'جرّب شحنات حية:',

    // Action Cards
    card1Title: 'طلب عرض سعر',
    card1Sub: 'احسب تكلفة شحنتك وحجمها بدقة',
    card2Title: 'تتبع شحنتك',
    card2Sub: '11 مرحلة من الصين وحتى مصر',
    card3Title: 'شحن لحد مخزنك',
    card3Sub: 'توصيل داخلي لجميع المحافظات',
    card4Title: 'تواصل معنا',
    card4Sub: 'واتساب ودعم فني على مدار الساعة',

    // Features Strip
    feat1: 'متابعة لحظية',
    feat2: 'أسعار تنافسية',
    feat3: 'أمان وموثوقية',

    // CBM Calculator
    cbmTitle: 'حاسبة الحجم CBM والتكلفة التقديرية',
    cbmHeader: 'احسب حجم بضاعتك قبل الشحن',
    cbmSub: 'أدخل أبعاد الكرتونة الواحدة بالسنتيمتر وعدد الكراتين لحساب الحجم الكلي بالمتر المكعب (CBM) المناسب للشحن الجزئي (LCL) أو الحاوية الكاملة:',
    lengthCm: 'الطول (سم)',
    widthCm: 'العرض (سم)',
    heightCm: 'الارتفاع (سم)',
    cartonCount: 'عدد الكراتين / الطرود',
    weightKg: 'الوزن التقريبي الإجمالي (كجم)',
    cbmResultLabel: 'الحجم الإجمالي المقدر:',
    bestFit: 'النوع الأنسب:',
    lclText: 'شحن جزئي (LCL)',
    fclText: 'حاوية كاملة (FCL)',
    fixCbmBtn: 'تثبيت هذا الحجم وطلب تسعير',
    officialQuoteBtn: 'طلب تسعير رسمي ➔',

    // 11 Stages on Home
    stagesSectionTitle: 'مسار شحنتك الشفاف',
    stagesSectionHeader: '11 مرحلة متكاملة من الصين حتى مخزنك',
    stagesSectionSub: 'فيجن لا تتركك في حيرة؛ يتم توثيق شحنتك ومشاركتها معك خطوة بخطوة من لحظة الاستلام في الصين وحتى الاستلام النهائي بمصر.',

    // Quote Page
    quotePageTitle: 'طلب عرض سعر شحن بحري رسمي',
    quotePageSub: 'من موانئ ومخازن الصين 🇨🇳 إلى الموانئ المصرية 🇪🇬',
    stepClient: 'بيانات العميل',
    stepCargo: 'المورد والبضاعة',
    stepSuccess: 'النتيجة',
    fullNameCompany: 'الاسم الكامل أو اسم الشركة',
    mobilePhone: 'رقم الموبايل / واتساب (المصري)',
    emailOpt: 'البريد الإلكتروني (اختياري)',
    nextToCargo: 'التالي: بيانات المورد والبضاعة والشحن',
    supplierChinaBox: 'بيانات المورد والمصنع في الصين (China Supplier)',
    supplierNameLabel: 'اسم المورد / المصنع بالصين',
    supplierContactLabel: 'هاتف المورد أو معرف WeChat',
    pickupCityChina: 'مدينة استلام البضاعة 🇨🇳',
    destPortEgypt: 'ميناء الوصول في مصر 🇪🇬',
    shippingModeLabel: 'نوع الشحن البحري',
    lclOption: '📦 شحن جزئي (LCL)',
    lclSub: 'تجميع كراتين بالمتر المكعب',
    fclOption: '🚢 حاوية كاملة (FCL)',
    fclSub: 'حاويات 20 أو 40 قدم',
    containerSizeLabel: 'مقاس الحاوية',
    containerCountLabel: 'عدد الحاويات',
    cargoDescLabel: 'نوع ووصف البضاعة',
    cbmLabel: 'الحجم (CBM)',
    grossWeightLabel: 'الوزن (كجم)',
    packagesCountLabel: 'عدد الطرود',
    needInspectionLabel: 'أحتاج إلى فحص وتصوير البضاعة في مستودع الصين قبل التعبئة',
    needInsuranceLabel: 'طلب وثيقة تأمين بحري على البضاعة',
    uploadDocsHeader: 'رفع الفواتير وكشف التعبئة أو صور البضاعة',
    uploadBtnText: 'اختر ملفاً من هاتفك أو جهازك',
    estPreviewTitle: 'التكلفة التقديرية المبدئية:',
    transitDuration: 'مدة الإبحار: 25 - 32 يوم',
    submitQuoteBtn: 'إرسال طلب السعر لاعتماد الإدارة ➔',

    // Track Page
    trackPageTitle: 'نظام تتبع الشحنات البحرية',
    trackPageSub: 'تابع خط سير حاويتك من الصين حتى تفريغها في مصر',
    searchBtnText: 'بحث',
    officialTrackNo: 'رقم الشحنة المعتمد',
    currentStageBadge: 'المرحلة الحالية:',
    clientLabel: 'العميل:',
    shippingTypeLabel: 'نوع الشحن',
    destPortLabel: 'ميناء الوصول',
    containerNoLabel: 'رقم الحاوية',
    vesselLabel: 'اسم السفينة والرحلة',
    fromChinaToEgypt: 'المسار الملاحي الدولي: الصين ➔ مصر',
    stagesProgressHeader: 'مراحل الشحن والتتبع (11 مرحلة)',
    stagesProgressSub: 'تحديثات حية وموثقة من إدارة العمليات',
    deliveryOptionsTitle: 'خيارات استلام وتوصيل البضاعة بمصر',
    deliveryOptionsHeader: 'نوصل شحنتك لحد باب مخزنك أو استلمها من ساحة الميناء',
    optPortPickup: 'استلام من الميناء',
    optPortPickupSub: 'استلام الحاوية أو الطرود من ساحة ميناء الوصول بعد إنهاء الإفراج الجمركي مباشرة.',
    optWarehouseDelivery: 'توصيل لحد باب مخزنك',
    optWarehouseDeliverySub: 'سيارات نقل وتريلات متخصصة لنقل بضاعتك من الميناء مباشرة لمخزنك في أي محافظة بمصر.',
    warehouseAddressLabel: 'عنوان المخزن بالتفصيل في مصر',
    deliveryPhoneLabel: 'رقم هاتف مسؤول استلام المخزن',
    saveDeliveryBtn: 'حفظ عنوان وتفضيل التوصيل',
    docsTitle: 'مستندات الشحنة وصور الفحص',

    // Admin & General
    adminTitle: 'مركز إدارة الشحن البحري',
    adminSub: 'متابعة عروض الأسعار، إدارة مراحل الشحن الـ 11، العملاء، الوثائق، والماليات',
    roleSuperAdmin: 'المدير العام',
    rolePricing: 'مسؤول التسعير',
    roleOps: 'العمليات والمخازن',
    roleFinance: 'الحسابات',
    statsActiveShipments: 'الشحنات النشطة',
    statsPendingQuotes: 'طلبات الأسعار المعلقة',
    statsUsers: 'العملاء والتجار',
    statsRevenue: 'المبالغ المحصلة',
    tabQuotes: 'عروض الأسعار',
    tabStages: 'المراحل الـ 11',
    tabUsers: 'إدارة وحظر العملاء',
    tabDeliveries: 'توصيل المخازن',
    tabFinance: 'المدفوعات',
  },

  en: {
    // Top & Nav
    directLine: 'Direct Trade & Freight: China 🇨🇳 ➔ Egypt • KSA • UAE',
    customerSupport: 'Support: +20 100 000 0001',
    brandName: 'VISION SHIPPING',
    brandTagline: 'Trade & Sea Freight • China ➔ MENA',
    navHome: 'Home',
    navMarket: 'Suppliers Market',
    navQuote: 'Request Quote',
    navTrack: 'Track Shipment',
    navPortal: 'Client Portal',
    navAdmin: 'Admin Dashboard',
    navLogin: 'Login',
    navLogout: 'Logout',
    navStaff: 'Staff',
    notifications: 'Notifications & Alerts',
    markAllRead: 'Mark all as read',
    noNotifications: 'No new notifications',

    // Hero
    heroTitle1: 'Cargo from China..',
    heroTitle2: 'Simpler with Us',
    heroSub: 'Vision Shipping: Calculate cargo, track step-by-step through 11 stages, and pick up from port or get door-to-door warehouse delivery.',
    trackInputPlaceholder: 'Enter tracking number (e.g., VS-2026-1001)',
    trackBtn: 'Track',
    trySample: 'Try live shipments:',

    // Action Cards
    card1Title: 'Request Quote',
    card1Sub: 'Accurate freight cost & CBM estimation',
    card2Title: 'Track Shipment',
    card2Sub: '11 stages from China to Egypt',
    card3Title: 'Door-to-Door Delivery',
    card3Sub: 'Inland trucking to any governorate',
    card4Title: 'Contact Us',
    card4Sub: '24/7 WhatsApp & logistics support',

    // Features Strip
    feat1: 'Realtime Tracking',
    feat2: 'Competitive Rates',
    feat3: 'Trusted & Insured',

    // CBM Calculator
    cbmTitle: 'CBM & Freight Cost Calculator',
    cbmHeader: 'Calculate Your Cargo Volume Before Shipping',
    cbmSub: 'Enter carton dimensions (cm) and quantity to calculate total volume in cubic meters (CBM) for LCL consolidation or full container (FCL):',
    lengthCm: 'Length (cm)',
    widthCm: 'Width (cm)',
    heightCm: 'Height (cm)',
    cartonCount: 'Cartons / Packages Count',
    weightKg: 'Approx Gross Weight (kg)',
    cbmResultLabel: 'Estimated Total Volume:',
    bestFit: 'Recommended Mode:',
    lclText: 'Less Container Load (LCL)',
    fclText: 'Full Container Load (FCL)',
    fixCbmBtn: 'Use This Volume & Request Quote',
    officialQuoteBtn: 'Request Official Quote ➔',

    // 11 Stages on Home
    stagesSectionTitle: 'Transparent Milestones',
    stagesSectionHeader: '11 Integrated Stages from China to Your Warehouse',
    stagesSectionSub: 'Vision keeps you in full control; every milestone is verified with timestamp and notes from loading in China to delivery in Egypt.',

    // Quote Page
    quotePageTitle: 'Request Official Sea Freight Quotation',
    quotePageSub: 'From China Hubs 🇨🇳 to Egyptian Ports 🇪🇬',
    stepClient: 'Client Info',
    stepCargo: 'Supplier & Cargo',
    stepSuccess: 'Confirmed',
    fullNameCompany: 'Full Name or Company Name',
    mobilePhone: 'Mobile / WhatsApp (Egyptian #)',
    emailOpt: 'Email Address (Optional)',
    nextToCargo: 'Next: Supplier, Cargo & Route Details',
    supplierChinaBox: 'China Supplier & Factory Details',
    supplierNameLabel: 'Supplier / Factory Name in China',
    supplierContactLabel: 'Supplier Phone or WeChat ID',
    pickupCityChina: 'Cargo Pickup City in China 🇨🇳',
    destPortEgypt: 'Destination Port in Egypt 🇪🇬',
    shippingModeLabel: 'Sea Freight Shipping Mode',
    lclOption: '📦 LCL Consolidation',
    lclSub: 'Shared container by CBM volume',
    fclOption: '🚢 FCL Full Container',
    fclSub: '20ft, 40ft or 40ft HC Containers',
    containerSizeLabel: 'Container Size',
    containerCountLabel: 'Container Quantity',
    cargoDescLabel: 'Cargo Type & Commodity Description',
    cbmLabel: 'Volume (CBM)',
    grossWeightLabel: 'Gross Weight (kg)',
    packagesCountLabel: 'Packages Count',
    needInspectionLabel: 'I require cargo inspection and photos in China hub before stuffing',
    needInsuranceLabel: 'Request marine cargo insurance policy',
    uploadDocsHeader: 'Upload Commercial Invoices, Packing List, or Cargo Photos',
    uploadBtnText: 'Select file from your phone or device',
    estPreviewTitle: 'Estimated Initial Quote:',
    transitDuration: 'Transit Time: 25 - 32 Days',
    submitQuoteBtn: 'Submit Quote Request to Operations ➔',

    // Track Page
    trackPageTitle: 'Maritime Cargo Tracking System',
    trackPageSub: 'Follow your container live from China ports to Egypt discharge',
    searchBtnText: 'Search',
    officialTrackNo: 'Official Tracking Number',
    currentStageBadge: 'Active Milestone:',
    clientLabel: 'Client:',
    shippingTypeLabel: 'Shipping Mode',
    destPortLabel: 'Destination Port',
    containerNoLabel: 'Container No.',
    vesselLabel: 'Vessel & Voyage',
    fromChinaToEgypt: 'International Sea Route: China ➔ Egypt',
    stagesProgressHeader: 'Shipping & Milestone Progress (11 Stages)',
    stagesProgressSub: 'Live updates verified by Vision Operations Hub',
    deliveryOptionsTitle: 'Discharge & Delivery Preferences in Egypt',
    deliveryOptionsHeader: 'Pick up from port yard or delivered straight to your warehouse',
    optPortPickup: 'Port Yard Pickup',
    optPortPickupSub: 'Collect container/parcels at destination port customs yard upon release.',
    optWarehouseDelivery: 'Door-to-Door Warehouse Delivery',
    optWarehouseDeliverySub: 'Dedicated flatbed trucks transporting your goods directly to your factory or warehouse.',
    warehouseAddressLabel: 'Detailed Warehouse Address in Egypt',
    deliveryPhoneLabel: 'Receiving Contact Phone Number',
    saveDeliveryBtn: 'Save Delivery Preference',
    docsTitle: 'Shipment Documents & Inspection Photos',

    // Admin & General
    adminTitle: 'Maritime Operations & Control Center',
    adminSub: 'Manage quotations, 11 shipping stages, registered clients, documents, and billing',
    roleSuperAdmin: 'Super Admin',
    rolePricing: 'Pricing Officer',
    roleOps: 'Operations Hub',
    roleFinance: 'Finance & Billing',
    statsActiveShipments: 'Active Shipments',
    statsPendingQuotes: 'Pending Quotes',
    statsUsers: 'Registered Merchants',
    statsRevenue: 'Collected Revenue',
    tabQuotes: 'Quotation Requests',
    tabStages: '11 Milestones',
    tabUsers: 'Customer Management & Ban',
    tabDeliveries: 'Inland Deliveries',
    tabFinance: 'Payments & Billing',
  },

  zh: {
    // Top & Nav
    directLine: '中埃直航海运干线：中国 🇨🇳 ➔ 埃及 🇪🇬',
    customerSupport: '客服热线：+20 100 000 0001',
    brandName: 'VISION SHIPPING',
    brandTagline: '远景海运与供应链 • 中国至埃及/沙特/阿联酋',
    navHome: '首页',
    navMarket: '认证工厂商城',
    navQuote: '申请报价',
    navTrack: '货物追踪',
    navPortal: '客户中心',
    navAdmin: '管理后台',
    navLogin: '登录',
    navLogout: '退出',
    navStaff: '管理权限',
    notifications: '通知与提醒',
    markAllRead: '标记全部已读',
    noNotifications: '暂无新通知',

    // Hero
    heroTitle1: '中国海运发货..',
    heroTitle2: '更省心、更快捷',
    heroSub: '远景海运（Vision Shipping）：精准计算方数，11大关键节点全程实时追踪，支持埃及港口自提或直达您仓库。',
    trackInputPlaceholder: '输入运单号（例如：VS-2026-1001）',
    trackBtn: '查询',
    trySample: '测试运单：',

    // Action Cards
    card1Title: '申请报价',
    card1Sub: '精准核算海运费与CBM立方数',
    card2Title: '运单追踪',
    card2Sub: '中埃海运11大关键节点实时更新',
    card3Title: '送货到仓',
    card3Sub: '埃及全境陆运内陆派送服务',
    card4Title: '联系我们',
    card4Sub: '24小时微信与专属客服支持',

    // Features Strip
    feat1: '实时可视化追踪',
    feat2: '高性价比海运价',
    feat3: '安全保障与货险',

    // CBM Calculator
    cbmTitle: 'CBM立方数与海运费估算器',
    cbmHeader: '发货前快速核算货物总体积',
    cbmSub: '输入单箱尺寸（厘米）及箱数，自动核算拼箱（LCL）或整柜（FCL）总体积（立方米 CBM）：',
    lengthCm: '长 (cm)',
    widthCm: '宽 (cm)',
    heightCm: '高 (cm)',
    cartonCount: '总箱数 / 件数',
    weightKg: '预估总毛重 (kg)',
    cbmResultLabel: '预估总体积：',
    bestFit: '推荐运输方式：',
    lclText: '拼箱散货 (LCL)',
    fclText: '整柜集装箱 (FCL)',
    fixCbmBtn: '以此体积快速申请正式报价',
    officialQuoteBtn: '获取正式报价 ➔',

    // 11 Stages on Home
    stagesSectionTitle: '全流程透明化节点',
    stagesSectionHeader: '从中方仓库到埃方仓库的11大节点',
    stagesSectionSub: '从义乌/广州仓库收货装箱，到抵达亚历山大/苏赫奈港清关派送，每个环节均有真实时间与记录。',

    // Quote Page
    quotePageTitle: '申请中埃海运正式报价单',
    quotePageSub: '中国各大口岸 🇨🇳 至 埃及各大港口 🇪🇬',
    stepClient: '客户信息',
    stepCargo: '供货商与货物',
    stepSuccess: '完成提交',
    fullNameCompany: '全名或公司名称',
    mobilePhone: '联系手机 / WhatsApp (埃及号码)',
    emailOpt: '电子邮箱（选填）',
    nextToCargo: '下一步：填写中国供货商与货物详情',
    supplierChinaBox: '中国供货商与工厂信息 (China Supplier)',
    supplierNameLabel: '中国供货商 / 工厂名称',
    supplierContactLabel: '供货商手机号或微信号',
    pickupCityChina: '中国接货城市 🇨🇳',
    destPortEgypt: '埃及目的港 🇪🇬',
    shippingModeLabel: '海运方式',
    lclOption: '📦 散货拼箱 (LCL)',
    lclSub: '按CBM体积拼箱配载',
    fclOption: '🚢 整箱集装箱 (FCL)',
    fclSub: '20尺、40尺、40高柜',
    containerSizeLabel: '柜型尺寸',
    containerCountLabel: '集装箱数量',
    cargoDescLabel: '货物名称与品类描述',
    cbmLabel: '总体积 (CBM)',
    grossWeightLabel: '总毛重 (kg)',
    packagesCountLabel: '总包装件数',
    needInspectionLabel: '装柜前需要在中国仓库进行验货与拍照确认',
    needInsuranceLabel: '购买国际海运货物运输一切险',
    uploadDocsHeader: '上传形式发票、装箱单或货物实拍图',
    uploadBtnText: '从手机或电脑选择文件上传',
    estPreviewTitle: '预估起始参考价：',
    transitDuration: '预计航程：25 - 32 天',
    submitQuoteBtn: '提交报价申请至运营审核 ➔',

    // Track Page
    trackPageTitle: '中埃海运货物追踪系统',
    trackPageSub: '实时掌控集装箱从中方口岸至埃方目的港动态',
    searchBtnText: '查询',
    officialTrackNo: '正式追踪运单号',
    currentStageBadge: '当前运输节点：',
    clientLabel: '托运客户：',
    shippingTypeLabel: '运输类别',
    destPortLabel: '目的港口',
    containerNoLabel: '集装箱柜号',
    vesselLabel: '配载母船与航次',
    fromChinaToEgypt: '国际海运航线：中国 ➔ 埃及',
    stagesProgressHeader: '运输全流程进度（11大关键节点）',
    stagesProgressSub: '由中埃两国远景运营团队实时审核与更新',
    deliveryOptionsTitle: '埃及港口清关后提货偏好',
    deliveryOptionsHeader: '可选择港口堆场自提，或专车派送至您指定的埃及仓库',
    optPortPickup: '目的港堆场自提',
    optPortPickupSub: '清关放行后直接在港区堆场提取货柜或散件。',
    optWarehouseDelivery: '内陆直达派送到仓',
    optWarehouseDeliverySub: '安排专业重卡将集装箱或托盘货物直接送达您在埃及境内的工厂或仓库。',
    warehouseAddressLabel: '埃及境内收货仓库详细地址',
    deliveryPhoneLabel: '收货仓库联系人电话',
    saveDeliveryBtn: '保存并确认派送方式',
    docsTitle: '海运单证、提单与验货照片',

    // Admin & General
    adminTitle: '中埃海运调度与运营管理后台',
    adminSub: '统筹报价审批、11节点更新、托运商管理、单据归档与财务核销',
    roleSuperAdmin: '总管理员',
    rolePricing: '商务报价主管',
    roleOps: '中埃现场调度',
    roleFinance: '财务账目',
    statsActiveShipments: '在途活跃海运单',
    statsPendingQuotes: '待处理报价申请',
    statsUsers: '注册托运商',
    statsRevenue: '已核销总款项',
    tabQuotes: '报价管理',
    tabStages: '11节点调度',
    tabUsers: '客户管理与封禁',
    tabDeliveries: '内陆派送',
    tabFinance: '收付款核销',
  },
};

const RTL_LANG_CODES = ['ar', 'ur', 'fa', 'he', 'ps', 'ku', 'sd'];

interface I18nContextType {
  lang: Language;
  setLang: (l: Language) => void;
  dir: 'rtl' | 'ltr';
  isRTL: boolean;
  deviceLocale: string;
  foreignLangCode: string | null;
  t: (key: string) => string;
  tx: (ar: string, en: string, zh?: string) => string;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'ar',
  setLang: () => {},
  dir: 'rtl',
  isRTL: true,
  deviceLocale: 'ar-EG',
  foreignLangCode: null,
  t: (k) => k,
  tx: (ar) => ar,
});

function engageUniversalForeignBridge(sourceLang: string, targetLang: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const cookieVal = `/${sourceLang}/${targetLang}`;
    document.cookie = `googtrans=${cookieVal}; path=/; SameSite=Lax`;

    if (!document.getElementById('vision-universal-translate-holder')) {
      const holder = document.createElement('div');
      holder.id = 'vision-universal-translate-holder';
      holder.style.display = 'none';
      document.body.appendChild(holder);

      (window as any).visionTranslateInit = () => {
        try {
          if ((window as any).google?.translate?.TranslateElement) {
            new (window as any).google.translate.TranslateElement(
              { pageLanguage: sourceLang, autoDisplay: false },
              'vision-universal-translate-holder'
            );
          }
        } catch {}
      };

      const script = document.createElement('script');
      script.src = 'https://translate.google.com/translate_a/element.js?cb=visionTranslateInit';
      script.async = true;
      document.body.appendChild(script);
    }
  } catch {}
}

function clearUniversalForeignBridge() {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
  } catch {}
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('ar');
  const [dir, setDirState] = useState<'rtl' | 'ltr'>('rtl');
  const [deviceLocale, setDeviceLocale] = useState<string>('ar-EG');
  const [foreignLangCode, setForeignLangCode] = useState<string | null>(null);

  useEffect(() => {
    const rawDeviceLocale =
      (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'ar-EG';
    setDeviceLocale(rawDeviceLocale);
    const primaryDeviceCode = rawDeviceLocale.split('-')[0].toLowerCase();

    // 1. Check if user explicitly selected a manual language override
    const manualSaved = localStorage.getItem('vision_lang_manual') as Language | null;
    if (manualSaved && (manualSaved === 'ar' || manualSaved === 'en' || manualSaved === 'zh')) {
      const resolvedDir = manualSaved === 'ar' ? 'rtl' : 'ltr';
      setLangState(manualSaved);
      setDirState(resolvedDir);
      setForeignLangCode(null);
      clearUniversalForeignBridge();
      document.documentElement.lang = manualSaved;
      document.documentElement.dir = resolvedDir;
      return;
    }

    // 2. Automatic Device-Language Adaptation ("يفتح بلغة الجهاز مهما كانت")
    if (primaryDeviceCode === 'ar') {
      setLangState('ar');
      setDirState('rtl');
      setForeignLangCode(null);
      document.documentElement.lang = 'ar';
      document.documentElement.dir = 'rtl';
    } else if (primaryDeviceCode === 'zh') {
      setLangState('zh');
      setDirState('ltr');
      setForeignLangCode(null);
      document.documentElement.lang = 'zh';
      document.documentElement.dir = 'ltr';
    } else if (primaryDeviceCode === 'en') {
      setLangState('en');
      setDirState('ltr');
      setForeignLangCode(null);
      document.documentElement.lang = 'en';
      document.documentElement.dir = 'ltr';
    } else {
      // Any other device language worldwide (fr, tr, de, es, ru, hi, ur, fa, it, pt, ja, ko...)
      const isDeviceRtl = RTL_LANG_CODES.includes(primaryDeviceCode);
      const baseLang: Language = isDeviceRtl ? 'ar' : 'en';
      const resolvedDir: 'rtl' | 'ltr' = isDeviceRtl ? 'rtl' : 'ltr';
      setLangState(baseLang);
      setDirState(resolvedDir);
      setForeignLangCode(primaryDeviceCode);
      document.documentElement.lang = primaryDeviceCode;
      document.documentElement.dir = resolvedDir;
      engageUniversalForeignBridge(baseLang, primaryDeviceCode);
    }
  }, []);

  const setLang = (newLang: Language) => {
    const resolvedDir = newLang === 'ar' ? 'rtl' : 'ltr';
    setLangState(newLang);
    setDirState(resolvedDir);
    setForeignLangCode(null);
    localStorage.setItem('vision_lang_manual', newLang);
    localStorage.setItem('vision_lang', newLang);
    clearUniversalForeignBridge();
    document.documentElement.lang = newLang;
    document.documentElement.dir = resolvedDir;
  };

  const t = (key: string): string => {
    const dict = DICTIONARY[lang] || DICTIONARY.en;
    return dict[key] || DICTIONARY.en[key] || DICTIONARY.ar[key] || key;
  };

  const tx = (ar: string, en: string, zh?: string): string => {
    if (lang === 'ar') return ar;
    if (lang === 'zh') return zh || en;
    return en;
  };

  return (
    <I18nContext.Provider
      value={{
        lang,
        setLang,
        dir,
        isRTL: dir === 'rtl',
        deviceLocale,
        foreignLangCode,
        t,
        tx,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  return useContext(I18nContext);
}
