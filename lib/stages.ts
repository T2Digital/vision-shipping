export interface StageDefinition {
  index: number;
  key: string;
  titleAr: string;
  titleEn: string;
  titleZh: string;
  descriptionAr: string;
  defaultLocationAr: string;
}

export const SHIPPING_STAGES: StageDefinition[] = [
  {
    index: 1,
    key: "REQUEST_RECEIVED",
    titleAr: "تم استلام طلب الشحن",
    titleEn: "Shipping Request Received",
    titleZh: "已收到货运申请",
    descriptionAr: "تم تسجيل تفاصيل الشحنة وجاري المراجعة المبدئية",
    defaultLocationAr: "منصة فيجن الرقمية",
  },
  {
    index: 2,
    key: "QUOTE_CONFIRMED",
    titleAr: "تم تأكيد عرض السعر",
    titleEn: "Quotation Confirmed",
    titleZh: "报价已确认",
    descriptionAr: "تمت مراجعة التسعير واعتماد العقد وتخصيص رقم الشحنة",
    defaultLocationAr: "إدارة العمليات",
  },
  {
    index: 3,
    key: "CARGO_RECEIVED_CHINA",
    titleAr: "تم استلام البضاعة في الصين",
    titleEn: "Cargo Received at China Hub",
    titleZh: "中国仓库已收货",
    descriptionAr: "استلم فريقنا البضاعة من المصنع/المورد في مستودع الصين",
    defaultLocationAr: "مستودع كوانزو / إيوو - الصين",
  },
  {
    index: 4,
    key: "INSPECTION_CONSOLIDATION",
    titleAr: "البضاعة قيد الفحص والتجميع",
    titleEn: "Inspection & Consolidation",
    titleZh: "货物验货与拼箱中",
    descriptionAr: "فحص سلامة الكراتين ومطابقة القياسات والأوزان والـ CBM وتصوير الشحنة",
    defaultLocationAr: "مستودع التجميع بالصين",
  },
  {
    index: 5,
    key: "CARGO_PREPARED",
    titleAr: "تم تجهيز الشحنة",
    titleEn: "Shipment Prepared for Loading",
    titleZh: "货物包装封箱完毕",
    descriptionAr: "تم ترقيم الطرود ولصق الباركود وتجهيز منافست الشحن والتعبئة بالحاوية",
    defaultLocationAr: "ميناء الشحن بالصين",
  },
  {
    index: 6,
    key: "BOOKED_SHIPPED",
    titleAr: "تم الحجز والشحن البحري",
    titleEn: "Booked & Loaded on Vessel",
    titleZh: "已配载装船",
    descriptionAr: "تم إنهاء إجراءات الجمارك الصينية وركوب الحاوية على ظهر السفينة",
    defaultLocationAr: "ميناء نينغبو / شنغهاي - الصين",
  },
  {
    index: 7,
    key: "IN_TRANSIT",
    titleAr: "الشحنة في الطريق إلى مصر",
    titleEn: "Vessel in Transit to Egypt",
    titleZh: "船舶航行中（前往埃及）",
    descriptionAr: "السفينة مبحرة في البحر عبر المسار الملاحي الدولي متجهة للموانئ المصرية",
    defaultLocationAr: "المسار الملاحي الدولي",
  },
  {
    index: 8,
    key: "ARRIVED_EGYPT_PORT",
    titleAr: "وصلت الشحنة إلى الميناء المصري",
    titleEn: "Arrived at Egyptian Port",
    titleZh: "已抵达埃及港口",
    descriptionAr: "رست السفينة وبدأ تفريغ الحاويات في ساحة الميناء",
    defaultLocationAr: "ميناء الإسكندرية / السخنة",
  },
  {
    index: 9,
    key: "CUSTOMS_CLEARANCE",
    titleAr: "الإجراءات الجمركية والتخليص",
    titleEn: "Customs Clearance & Inspection",
    titleZh: "海关清关与查验中",
    descriptionAr: "سريان إجراءات الفحص والكشف وسداد الرسوم وإذن الإفراج الملاحي",
    defaultLocationAr: "ساحة الفحص الجمركي",
  },
  {
    index: 10,
    key: "READY_FOR_PICKUP",
    titleAr: "جاهزة للاستلام أو التوصيل",
    titleEn: "Ready for Pickup or Delivery",
    titleZh: "可提货或安排派送",
    descriptionAr: "تم الإفراج النهائي عن الشحنة ونقلها لمستودع التوزيع أو جاهزية الاستلام",
    defaultLocationAr: "مستودع فيجن بمصر",
  },
  {
    index: 11,
    key: "DELIVERED",
    titleAr: "تم تسليم الشحنة للعميل",
    titleEn: "Shipment Delivered Successfully",
    titleZh: "货物已成功签收",
    descriptionAr: "تم تسليم البضاعة للعميل وإغلاق ملف الشحنة بنجاح",
    defaultLocationAr: "مقر / مخزن العميل",
  },
];
