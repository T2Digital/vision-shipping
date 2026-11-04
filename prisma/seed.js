const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function main() {
  console.log("Cleaning old data...");
  await prisma.notification.deleteMany({});
  await prisma.shipmentDocument.deleteMany({});
  await prisma.shipmentStage.deleteMany({});
  await prisma.shipment.deleteMany({});
  await prisma.quoteRequest.deleteMany({});
  await prisma.user.deleteMany({});

  console.log("Hashing passwords with bcrypt (Cost: 10)...");
  const hashedAdminPass = await bcrypt.hash("admin", 10);
  const hashedOpsPass = await bcrypt.hash("ops", 10);
  const hashedPricingPass = await bcrypt.hash("pricing", 10);
  const hashedClientPass = await bcrypt.hash("123", 10);

  console.log("Creating enterprise users with bcrypt security...");
  const admin = await prisma.user.create({
    data: {
      name: "إدارة فيجن للشحن البحري",
      email: "admin@vision-shipping.com",
      phone: "+201000000001",
      whatsapp: "+201000000001",
      role: "ADMIN",
      company: "Vision Shipping Egypt & China",
      password: hashedAdminPass,
    },
  });

  const ops = await prisma.user.create({
    data: {
      name: "مهندس العمليات والمخازن",
      email: "ops@vision-shipping.com",
      phone: "+201000000002",
      role: "OPERATIONS",
      company: "Vision Logistics China Hub",
      password: hashedOpsPass,
    },
  });

  const pricing = await prisma.user.create({
    data: {
      name: "مسؤول التسعير والعقود",
      email: "pricing@vision-shipping.com",
      phone: "+201000000003",
      role: "PRICING",
      company: "Vision Shipping Egypt",
      password: hashedPricingPass,
    },
  });

  const client1 = await prisma.user.create({
    data: {
      name: "أحمد محمد علي",
      email: "ahmed@trade.com",
      phone: "+201012345678",
      whatsapp: "+201012345678",
      role: "CLIENT",
      company: "الأهرام للتجارة والاستيراد",
      password: hashedClientPass,
    },
  });

  const client2 = await prisma.user.create({
    data: {
      name: "محمود حسن الديب",
      email: "mahmoud@imports.com",
      phone: "+201098765432",
      whatsapp: "+201098765432",
      role: "CLIENT",
      company: "الدلتا للتوريدات والمعدات",
      password: hashedClientPass,
    },
  });

  console.log("Creating quote requests...");
  const quote1 = await prisma.quoteRequest.create({
    data: {
      requestNumber: "VS-REQ-2026-1001",
      userId: client1.id,
      clientName: "أحمد محمد علي",
      clientPhone: "+201012345678",
      clientEmail: "ahmed@trade.com",
      originCountry: "الصين",
      supplierCity: "إيوو (Yiwu)",
      supplierName: "Yiwu Golden Dragon Trading Co.",
      supplierContact: "WeChat: yiwu_dragon_88",
      destinationPort: "ميناء الإسكندرية",
      shippingType: "FCL (حاوية كاملة)",
      containerType: "40 قدم (40ft)",
      containerCount: 1,
      packageCount: 650,
      grossWeight: 14500,
      volumeCBM: 58.5,
      cargoType: "أجهزة كهربائية وإكسسوارات إلكترونية",
      needInspection: true,
      needInsurance: true,
      status: "ACCEPTED",
      quotedPriceUSD: 3200,
      seaFreightCost: 2450,
      originCharges: 250,
      destCharges: 350,
      extraServicesCost: 150,
      estimatedTransitDays: "25 - 30 يوم",
      quoteNotes: "يشمل رسوم الفحص وتوثيق الطرود قبل الإبحار",
      quotedAt: new Date(Date.now() - 20 * 86400000),
    },
  });

  const quote2 = await prisma.quoteRequest.create({
    data: {
      requestNumber: "VS-REQ-2026-1002",
      userId: client2.id,
      clientName: "محمود حسن الديب",
      clientPhone: "+201098765432",
      clientEmail: "mahmoud@imports.com",
      originCountry: "الصين",
      supplierCity: "كوانزو (Guangzhou)",
      supplierName: "Guangzhou Best Kitchenware",
      destinationPort: "ميناء العين السخنة",
      shippingType: "LCL (شحن جزئي)",
      packageCount: 120,
      grossWeight: 3100,
      volumeCBM: 14.2,
      cargoType: "أدوات ومستلزمات منزلية ومطابخ",
      needInspection: true,
      needInsurance: false,
      status: "QUOTED",
      quotedPriceUSD: 1650,
      seaFreightCost: 1150,
      originCharges: 150,
      destCharges: 250,
      extraServicesCost: 100,
      estimatedTransitDays: "28 - 32 يوم",
      quoteNotes: "السعر شامل التجميع والتغليف في مستودع كوانزو",
      quotedAt: new Date(Date.now() - 2 * 86400000),
    },
  });

  console.log("Creating active shipments with 11 tracking stages...");
  const stagesDefs = [
    { index: 1, titleAr: "تم استلام طلب الشحن", titleEn: "Shipping Request Received", titleZh: "已收到货运申请", desc: "تم تسجيل الشحنة واعتماد بيانات الحجز", loc: "منصة فيجن الرقمية" },
    { index: 2, titleAr: "تم تأكيد عرض السعر", titleEn: "Quotation Confirmed", titleZh: "报价已确认", desc: "تم قبول عرض السعر وإصدار كود الشحنة المعتمد", loc: "إدارة العمليات" },
    { index: 3, titleAr: "تم استلام البضاعة في الصين", titleEn: "Cargo Received at China Hub", titleZh: "中国仓库已收货", desc: "استلم مندوبنا البضاعة بمستودع التجميع في إيوو", loc: "مستودع إيوو - الصين" },
    { index: 4, titleAr: "البضاعة قيد الفحص والتجميع", titleEn: "Inspection & Consolidation", titleZh: "货物验货与拼箱中", desc: "تمت مطابقة الـ CBM والوزن القائم وتصوير سلامة الكراتين", loc: "مستودع الفحص - إيوو" },
    { index: 5, titleAr: "تم تجهيز الشحنة", titleEn: "Shipment Prepared for Loading", titleZh: "货物包装封箱完毕", desc: "تعبئة الحاوية ورص الطرود وإغلاق القفل الملاحي Seal", loc: "ميناء نينغبو - الصين" },
    { index: 6, titleAr: "تم الحجز والشحن البحري", titleEn: "Booked & Loaded on Vessel", titleZh: "已配载装船", desc: "تم الشحن على خط COSCO وإصدار بوليصة الشحن", loc: "ميناء نينغبو" },
    { index: 7, titleAr: "الشحنة في الطريق إلى مصر", titleEn: "Vessel in Transit to Egypt", titleZh: "船舶航行中（前往埃及）", desc: "السفينة عبرت المحيط الهندي وفي طريقها لمضيق باب المندب والبحر الأحمر", loc: "المسار الملاحي الدولي" },
    { index: 8, titleAr: "وصلت الشحنة إلى الميناء المصري", titleEn: "Arrived at Egyptian Port", titleZh: "已抵达埃及港口", desc: "رسو السفينة برصيف الحاويات وتفريغ الحاوية في ساحة الميناء", loc: "ميناء الإسكندرية" },
    { index: 9, titleAr: "الإجراءات الجمركية والتخليص", titleEn: "Customs Clearance & Inspection", titleZh: "海关清关与查验中", desc: "تقديم مستندات نافذة (ACI) وسريان الفحص بالأشعة وإصدار إذن الإفراج", loc: "الساحة الجمركية - الإسكندرية" },
    { index: 10, titleAr: "جاهزة للاستلام أو التوصيل", titleEn: "Ready for Pickup or Delivery", titleZh: "可提货或安排派送", desc: "تم اكتمال الإفراج الجمركي ونقل البضاعة لمستودع التوزيع", loc: "مستودع فيجن - الإسكندرية" },
    { index: 11, titleAr: "تم تسليم الشحنة للعميل", titleEn: "Shipment Delivered Successfully", titleZh: "货物已成功签收", desc: "تم تسليم البضاعة وتوقيع إيصال الاستلام بنجاح", loc: "مخزن العميل" },
  ];

  // Shipment 1: Stage 7
  const shipment1 = await prisma.shipment.create({
    data: {
      trackingNumber: "VS-2026-1001",
      quoteRequestId: quote1.id,
      userId: client1.id,
      clientName: "أحمد محمد علي",
      clientPhone: "+201012345678",
      shippingType: "FCL (حاوية كاملة)",
      containerType: "40 قدم (40ft)",
      containerNumber: "COSU6291048",
      vesselName: "COSCO SHIPPING GEMINI",
      voyageNumber: "042W",
      billOfLading: "COSU98124021",
      supplierCity: "إيوو (Yiwu)",
      destinationPort: "ميناء الإسكندرية",
      cargoDescription: "أجهزة كهربائية وإكسسوارات إلكترونية",
      grossWeightKg: 14500,
      volumeCBM: 58.5,
      packagesCount: 650,
      currentStageIndex: 7,
      currentStatusText: "السفينة في الطريق إلى مصر",
      estimatedArrival: new Date(Date.now() + 10 * 86400000),
      deliveryType: "WAREHOUSE_DELIVERY",
      warehouseAddress: "مدينة العاشر من رمضان - المنطقة الصناعية الثالثة B4 - مخزن الأهرام",
      deliveryPhone: "+201012345678",
      deliveryCostUSD: 180,
      totalAmountUSD: 3380,
      paidAmountUSD: 2000,
      paymentStatus: "PARTIAL",
      createdAt: new Date(Date.now() - 18 * 86400000),
    },
  });

  for (const s of stagesDefs) {
    const isCompleted = s.index < 7;
    const isCurrent = s.index === 7;
    let completedDate = null;
    if (isCompleted) {
      completedDate = new Date(Date.now() - (18 - s.index * 2.5) * 86400000);
    } else if (isCurrent) {
      completedDate = new Date(Date.now() - 1 * 86400000);
    }

    await prisma.shipmentStage.create({
      data: {
        shipmentId: shipment1.id,
        stageIndex: s.index,
        titleAr: s.titleAr,
        titleEn: s.titleEn,
        titleZh: s.titleZh,
        description: s.desc,
        location: s.loc,
        isCompleted,
        isCurrent,
        completedAt: completedDate,
        notes: isCurrent ? "السفينة تبحر بسرعة 18 عقدة وتتجه نحو خليج عدن متوقعة الدخول للبحر الأحمر" : null,
      },
    });
  }

  // Add documents for Shipment 1
  await prisma.shipmentDocument.createMany({
    data: [
      {
        shipmentId: shipment1.id,
        title: "بوليصة الشحن البحري الرسمية (Bill of Lading - B/L)",
        docType: "BL",
        fileUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80",
        fileSize: "2.4 MB",
      },
      {
        shipmentId: shipment1.id,
        title: "الفاتورة التجارية وكشف التعبئة (Invoice & Packing List)",
        docType: "INVOICE",
        fileUrl: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80",
        fileSize: "1.1 MB",
      },
      {
        shipmentId: shipment1.id,
        title: "تقرير فحص وتصوير الكراتين في مستودع إيوو",
        docType: "INSPECTION_PHOTO",
        fileUrl: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80",
        fileSize: "4.8 MB",
      },
    ],
  });

  console.log("Database seeded with bcrypt hashed credentials!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
