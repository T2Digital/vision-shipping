const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Cleaning old records...');
  await prisma.auditLog.deleteMany({});
  await prisma.paymentTransaction.deleteMany({});
  await prisma.productOrderItem.deleteMany({});
  await prisma.productOrder.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.supplier.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.shipmentDocument.deleteMany({});
  await prisma.shipmentStage.deleteMany({});
  await prisma.shipment.deleteMany({});
  await prisma.masterContainer.deleteMany({});
  await prisma.quoteRequest.deleteMany({});
  await prisma.domesticCourier.deleteMany({});
  await prisma.systemSetting.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('🔐 Hashing staff & client credentials with Bcrypt...');
  const hashedAdminPass = await bcrypt.hash('admin', 10);
  const hashedOpsPass = await bcrypt.hash('ops', 10);
  const hashedPricingPass = await bcrypt.hash('pricing', 10);
  const hashedFinancePass = await bcrypt.hash('finance', 10);
  const hashedClientPass = await bcrypt.hash('123', 10);

  console.log('👥 Creating RBAC staff and regional merchants...');
  const admin = await prisma.user.create({
    data: {
      name: 'المدير العام - فيجن للشحن والتجارة',
      email: 'admin@vision-shipping.com',
      phone: '+201000000001',
      whatsapp: '+201000000001',
      role: 'ADMIN',
      company: 'VISION SHIPPING & TRADE HQ',
      password: hashedAdminPass,
    },
  });

  await prisma.user.create({
    data: {
      name: 'مهندس العمليات والمخازن',
      email: 'ops@vision-shipping.com',
      phone: '+201000000002',
      role: 'OPERATIONS',
      company: 'Vision Logistics China & Ports Hub',
      password: hashedOpsPass,
    },
  });

  await prisma.user.create({
    data: {
      name: 'مسؤول التسعير والعقود الملاحية',
      email: 'pricing@vision-shipping.com',
      phone: '+201000000003',
      role: 'PRICING',
      company: 'Vision Freight Pricing Desk',
      password: hashedPricingPass,
    },
  });

  await prisma.user.create({
    data: {
      name: 'مدير الحسابات والتحصيل المالي',
      email: 'finance@vision-shipping.com',
      phone: '+201000000004',
      role: 'FINANCE',
      company: 'Vision Finance Department',
      password: hashedFinancePass,
    },
  });

  const clientEg = await prisma.user.create({
    data: {
      name: 'أحمد محمد علي',
      email: 'ahmed@trade.com',
      phone: '+201012345678',
      whatsapp: '+201012345678',
      role: 'CLIENT',
      countryCode: 'EG',
      shippingMark: 'VS-EG-1001',
      company: 'الأهرام للتجارة والاستيراد - القاهرة',
      password: hashedClientPass,
    },
  });

  const clientSa = await prisma.user.create({
    data: {
      name: 'فهد عبد الله العتيبي',
      email: 'fahad@riyadhtrade.sa',
      phone: '+966501234567',
      whatsapp: '+966501234567',
      role: 'CLIENT',
      countryCode: 'SA',
      shippingMark: 'VS-SA-1002',
      company: 'مؤسسة نجد للتوريدات التجارية - الرياض',
      password: hashedClientPass,
    },
  });

  console.log('⚙️ Initializing System Settings (Paymob Toggle, Exchange Rates, China Warehouses)...');
  const initialSettings = [
    { key: 'paymob_enabled', value: 'false', group: 'PAYMENT', description: 'التحكم في إظهار بوابة Paymob للعملاء' },
    { key: 'paymob_mode', value: 'TEST', group: 'PAYMENT', description: 'وضع الاختبار أو الإنتاج لبوابة Paymob' },
    { key: 'paymob_region', value: 'EG', group: 'PAYMENT', description: 'نطاق بوابة Paymob' },
    { key: 'bank_transfer_enabled', value: 'true', group: 'PAYMENT', description: 'تفعيل التحويل البنكي وإنستاباي' },
    { key: 'cod_local_stock_enabled', value: 'true', group: 'PAYMENT', description: 'تفعيل الدفع عند الاستلام للمخزون المحلي' },
    { key: 'instapay_address', value: 'visionshipping@instapay', group: 'PAYMENT', description: 'عنوان إنستاباي الرسمي' },
    { key: 'rate_usd_to_egp', value: '50.25', group: 'CURRENCY', description: 'سعر صرف الدولار مقابل الجنيه المصري' },
    { key: 'rate_usd_to_sar', value: '3.75', group: 'CURRENCY', description: 'سعر صرف الدولار مقابل الريال السعودي' },
    { key: 'rate_usd_to_aed', value: '3.67', group: 'CURRENCY', description: 'سعر صرف الدولار مقابل الدرهم الإماراتي' },
    { key: 'rate_usd_to_cny', value: '7.24', group: 'CURRENCY', description: 'سعر صرف الدولار مقابل اليوان الصيني' },
    { key: 'whatsapp_bot_enabled', value: 'true', group: 'WHATSAPP', description: 'تفعيل إشعارات بوت واتساب Baileys' },
  ];
  for (const s of initialSettings) {
    await prisma.systemSetting.create({ data: s });
  }

  console.log('🚚 Seeding Regional Domestic Last-Mile Couriers (Egypt, Saudi Arabia, UAE)...');
  const courierEgFleet = await prisma.domesticCourier.create({
    data: {
      code: 'VISION_FLEET_EG',
      nameAr: 'أسطول فيجن للنقل الثقيل والطبالي (الميناء لباب المخزن)',
      nameEn: 'Vision Heavy Freight Fleet Egypt',
      countryCode: 'EG',
      serviceType: 'CONTAINER_TRUCK',
      coverageZones: 'القاهرة الكبرى، العاشر من رمضان، 6 أكتوبر، الإسكندرية، السخنة، المحلة، دمياط',
      baseFeeUSD: 35,
      ratePerKgUSD: 0.04,
      ratePerCbmUSD: 12,
      estimatedDays: '24 - 48 ساعة من الإفراج الجمركي',
      apiAdapterType: 'MANUAL',
      contactPhone: '+201000000099',
    },
  });

  const courierBosta = await prisma.domesticCourier.create({
    data: {
      code: 'BOSTA_EG',
      nameAr: 'بوسطة للشحن السريع (Bosta Express)',
      nameEn: 'Bosta Express Egypt',
      countryCode: 'EG',
      serviceType: 'EXPRESS_PARCEL',
      coverageZones: 'جميع محافظات جمهورية مصر العربية (27 محافظة)',
      baseFeeUSD: 3.5,
      ratePerKgUSD: 0.25,
      ratePerCbmUSD: 22,
      estimatedDays: '1 - 3 أيام عمل',
      trackingUrlTemplate: 'https://bosta.co/ar-eg/tracking-shipments?shipment-number={AWB}',
      apiAdapterType: 'BOSTA',
    },
  });

  await prisma.domesticCourier.create({
    data: {
      code: 'SMSA_SA',
      nameAr: 'سمسا إكسبريس السعودية (SMSA Express)',
      nameEn: 'SMSA Express KSA',
      countryCode: 'SA',
      serviceType: 'PARCEL_AND_PALLET',
      coverageZones: 'الرياض، جدة، الدمام، الخبر، مكة، المدينة، القصيم وكافة مدن المملكة',
      baseFeeUSD: 8.5,
      ratePerKgUSD: 0.45,
      ratePerCbmUSD: 24,
      estimatedDays: '1 - 3 أيام عمل',
      trackingUrlTemplate: 'https://www.smsaexpress.com/sa/ar/trackdetails?tracknumbers={AWB}',
      apiAdapterType: 'SMSA',
    },
  });

  await prisma.domesticCourier.create({
    data: {
      code: 'NAQEL_SA',
      nameAr: 'ناقل إكسبريس للشحن والطبالي (Naqel Express)',
      nameEn: 'Naqel Express Saudi',
      countryCode: 'SA',
      serviceType: 'HEAVY_PALLET',
      coverageZones: 'ميناء جدة الإسلامي وميناء الملك عبد العزيز بالدمام إلى كافة مستودعات المملكة',
      baseFeeUSD: 28,
      ratePerKgUSD: 0.12,
      ratePerCbmUSD: 16,
      estimatedDays: '2 - 4 أيام عمل',
      trackingUrlTemplate: 'https://www.naqelexpress.com/ar/sa/tracking/?waybill={AWB}',
      apiAdapterType: 'WEBHOOK',
    },
  });

  await prisma.domesticCourier.create({
    data: {
      code: 'ARAMEX_AE',
      nameAr: 'أرامكس الإمارات والتوصيل التجاري (Aramex UAE)',
      nameEn: 'Aramex UAE Logistics',
      countryCode: 'AE',
      serviceType: 'PARCEL_AND_PALLET',
      coverageZones: 'دبي، جبل علي، أبوظبي، الشارقة، عجمان، رأس الخيمة، الفجيرة',
      baseFeeUSD: 7.0,
      ratePerKgUSD: 0.4,
      ratePerCbmUSD: 20,
      estimatedDays: '24 ساعة داخل الإمارات',
      trackingUrlTemplate: 'https://www.aramex.com/ae/ar/track/results?mode=0&ShipmentNumber={AWB}',
      apiAdapterType: 'ARAMEX',
    },
  });

  console.log('🏭 Seeding Contracted Chinese Partner Suppliers & Regional Catalog...');
  const supShenzhen = await prisma.supplier.create({
    data: {
      code: 'SUP-CN-101',
      nameAr: 'مصانع شينزن سمارت تك للإلكترونيات والطاقة',
      nameEn: 'Shenzhen SmartTech Energy & Electronics Co., Ltd.',
      nameZh: '深圳智科新能源电子有限公司',
      city: 'Shenzhen (شينزن)',
      province: 'Guangdong',
      specialtyAr: 'أنظمة الطاقة الشمسية، بطاريات الليثيوم، والإلكترونيات الذكية',
      rating: 4.95,
      yearsVerified: 8,
      contractBadge: 'شريك استراتيجي معتمد • فحص مصنعي 100%',
      wechatId: 'sz_smarttech_official',
      descriptionAr: 'مصنع متعاقد رسمياً مع فيجن لتوريد محولات الطاقة الشمسية وبطاريات الليثيوم بشهادات CE و SABER.',
    },
  });

  const supGuangzhou = await prisma.supplier.create({
    data: {
      code: 'SUP-CN-102',
      nameAr: 'مجموعة كوانزو رويال لتجهيزات الكافيهات والمطابخ الفندقية',
      nameEn: 'Guangzhou Royal HoReCa & Commercial Appliances',
      nameZh: '广州皇家商用厨具制造厂',
      city: 'Guangzhou (كوانزو)',
      province: 'Guangdong',
      specialtyAr: 'معدات الكافيهات، ماكينات الإسبريسو الاحترافية، وتجهيزات المطاعم',
      rating: 4.9,
      yearsVerified: 6,
      contractBadge: 'مورد حصري لأسواق مصر والخليج',
      wechatId: 'gz_royal_horeca',
      descriptionAr: 'توريد خطوط ومعدات الكافيهات التجارية بضمان قطع غيار وشحن آمن مبطن ضد الصدمات.',
    },
  });

  const supYiwu = await prisma.supplier.create({
    data: {
      code: 'SUP-CN-103',
      nameAr: 'اتحاد مصانع إيوو ونينغبو للأدوات الذكية والإضاءة',
      nameEn: 'Yiwu & Ningbo Lumina Smart Hardware Group',
      nameZh: '义乌宁波明辉智能五金照明集团',
      city: 'Yiwu / Ningbo (إيوو - نينغبو)',
      province: 'Zhejiang',
      specialtyAr: 'كشافات LED الصناعية، العدد الكهربائية اللا سلكية، ومستلزمات المنازل الذكية',
      rating: 4.88,
      yearsVerified: 7,
      contractBadge: 'مخزون فوري متاح في مصر والسعودية والإمارات',
      wechatId: 'yiwu_lumina_group',
      descriptionAr: 'تجميع وتوريد سريع بأقل حد أدنى للطلب MOQ مع توفر كميات حاضرة في المخازن الإقليمية.',
    },
  });

  await prisma.product.createMany({
    data: [
      {
        sku: 'VS-PRD-1001',
        supplierId: supShenzhen.id,
        titleAr: 'انفرتر طاقة شمسية هجين ذكي 6 كيلو وات (Hybrid MPPT 6KW)',
        titleEn: '6KW Smart Hybrid Solar Inverter MPPT Wi-Fi',
        titleZh: '6KW智能混合太阳能逆变器',
        descriptionAr: 'انفرتر هجين عالي الكفاءة مزود بشاشة لمس وربط Wi-Fi، متوافق مع بطاريات الليثيوم، معتمد بفسح سابر السعودي والمواصفات المصرية والإماراتية.',
        category: 'SOLAR_ENERGY',
        model3dType: 'SOLAR_CORE',
        imagesJson: JSON.stringify(['https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=900&q=80']),
        basePriceUSD: 345,
        comparePriceUSD: 420,
        tierPricingJson: JSON.stringify([
          { minQty: 5, priceUSD: 345 },
          { minQty: 20, priceUSD: 318 },
          { minQty: 50, priceUSD: 295 },
        ]),
        moq: 5,
        unitNameAr: 'جهاز',
        unitWeightKg: 13.5,
        unitVolumeCBM: 0.048,
        availableCountries: 'EG,SA,AE',
        stockEgypt: 45,
        stockSaudi: 60,
        stockUAE: 80,
        factoryLeadDays: 6,
        isFeatured: true,
      },
      {
        sku: 'VS-PRD-1002',
        supplierId: supGuangzhou.id,
        titleAr: 'ماكينة إسبريسو تجارية للكافيهات 2 جروب ستانلس ستيل إيطالي المضخة',
        titleEn: 'Commercial 2-Group Espresso Coffee Machine Dual Boiler',
        titleZh: '双头商用意式半自动咖啡机',
        descriptionAr: 'ماكينة قهوة احترافية للكافيهات والفنادق بغلاية مزدوجة من النحاس النقي ومضخة إيطالية 15 بار مع تحكم رقمي بدرجة الحرارة.',
        category: 'HOME_KITCHEN',
        model3dType: 'MACHINERY_PRO',
        imagesJson: JSON.stringify(['https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=900&q=80']),
        basePriceUSD: 890,
        comparePriceUSD: 1150,
        tierPricingJson: JSON.stringify([
          { minQty: 2, priceUSD: 890 },
          { minQty: 10, priceUSD: 825 },
          { minQty: 25, priceUSD: 770 },
        ]),
        moq: 2,
        unitNameAr: 'ماكينة',
        unitWeightKg: 54,
        unitVolumeCBM: 0.28,
        availableCountries: 'EG,SA,AE',
        stockEgypt: 12,
        stockSaudi: 25,
        stockUAE: 30,
        factoryLeadDays: 10,
        isFeatured: true,
      },
      {
        sku: 'VS-PRD-1003',
        supplierId: supShenzhen.id,
        titleAr: 'قفل باب ذكي ببصمة الوجه والكف والكاميرا ثلاثية الأبعاد (Smart Face Lock)',
        titleEn: '3D Face Recognition Smart Door Lock with HD Intercom',
        titleZh: '3D人脸识别全自动智能门锁',
        descriptionAr: 'قفل ذكي فائق الأمان يدعم بصمة الوجه 3D، بصمة الإصبع، تطبيق الموبايل، وكاميرا مراقبة مدمجة ببطارية ليثيوم تدوم 8 أشهر.',
        category: 'SMART_GADGETS',
        model3dType: 'CUBE_TECH',
        imagesJson: JSON.stringify(['https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80']),
        basePriceUSD: 78,
        comparePriceUSD: 110,
        tierPricingJson: JSON.stringify([
          { minQty: 10, priceUSD: 78 },
          { minQty: 50, priceUSD: 69 },
          { minQty: 200, priceUSD: 61 },
        ]),
        moq: 10,
        unitNameAr: 'قطعة',
        unitWeightKg: 3.4,
        unitVolumeCBM: 0.014,
        availableCountries: 'EG,SA,AE',
        stockEgypt: 120,
        stockSaudi: 200,
        stockUAE: 250,
        factoryLeadDays: 5,
        isFeatured: true,
      },
      {
        sku: 'VS-PRD-1004',
        supplierId: supYiwu.id,
        titleAr: 'طقم معدات وشنيور صناعي لاسلكي Brushless 21V بحقيبة متكاملة',
        titleEn: '21V Brushless Cordless Power Drill & Impact Wrench Kit',
        titleZh: '21V无刷锂电冲击钻工具套装',
        descriptionAr: 'طقم مقاولات وصيانة احترافي بمحرك بدون شربون (Brushless) عالي العزم مع بطاريتين 4.0Ah وشاحن سريع.',
        category: 'INDUSTRIAL',
        model3dType: 'INDUSTRIAL_BOX',
        imagesJson: JSON.stringify(['https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80']),
        basePriceUSD: 42,
        comparePriceUSD: 59,
        tierPricingJson: JSON.stringify([
          { minQty: 20, priceUSD: 42 },
          { minQty: 100, priceUSD: 36.5 },
          { minQty: 300, priceUSD: 32.5 },
        ]),
        moq: 20,
        unitNameAr: 'حقيبة',
        unitWeightKg: 4.1,
        unitVolumeCBM: 0.018,
        availableCountries: 'EG,SA,AE',
        stockEgypt: 85,
        stockSaudi: 140,
        stockUAE: 90,
        factoryLeadDays: 7,
        isFeatured: true,
      },
      {
        sku: 'VS-PRD-1005',
        supplierId: supYiwu.id,
        titleAr: 'كشاف إنارة شوارع ومخازن بالطاقة الشمسية 400 وات IP67 ضد الماء',
        titleEn: '400W All-in-One Solar LED Street & Warehouse Floodlight IP67',
        titleZh: '400W一体化太阳能户外防水路灯',
        descriptionAr: 'كشاف إضاءة خارجية للمصانع والمزارع والمنتجعات مزود بلوح شمسي مونو كريستال وحساس حركة ذكي.',
        category: 'SOLAR_ENERGY',
        model3dType: 'SOLAR_CORE',
        imagesJson: JSON.stringify(['https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80']),
        basePriceUSD: 29,
        comparePriceUSD: 44,
        tierPricingJson: JSON.stringify([
          { minQty: 25, priceUSD: 29 },
          { minQty: 100, priceUSD: 24.5 },
          { minQty: 500, priceUSD: 21.0 },
        ]),
        moq: 25,
        unitNameAr: 'وحدة',
        unitWeightKg: 5.2,
        unitVolumeCBM: 0.022,
        availableCountries: 'EG,SA,AE',
        stockEgypt: 200,
        stockSaudi: 300,
        stockUAE: 180,
        factoryLeadDays: 5,
        isFeatured: false,
      },
      {
        sku: 'VS-PRD-1006',
        supplierId: supGuangzhou.id,
        titleAr: 'ماكينة تعبئة وتغليف سوائل وحبيبات أوتوماتيكية للمشاريع الصغيرة',
        titleEn: 'Automatic Vertical Granule & Liquid Packaging Machine Stainless',
        titleZh: '全自动立式颗粒液体包装机',
        descriptionAr: 'ماكينة تعبئة وتغليف أوتوماتيكية بالكامل من الإستانلس الغذائي 304 لتعبئة البن، البهارات، والمكسرات بدقة وزنية رقمية.',
        category: 'INDUSTRIAL',
        model3dType: 'MACHINERY_PRO',
        imagesJson: JSON.stringify(['https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=80']),
        basePriceUSD: 1480,
        comparePriceUSD: 1850,
        tierPricingJson: JSON.stringify([
          { minQty: 1, priceUSD: 1480 },
          { minQty: 5, priceUSD: 1360 },
        ]),
        moq: 1,
        unitNameAr: 'ماكينة',
        unitWeightKg: 135,
        unitVolumeCBM: 0.72,
        availableCountries: 'EG,SA,AE',
        stockEgypt: 0,
        stockSaudi: 4,
        stockUAE: 6,
        factoryLeadDays: 12,
        isFeatured: true,
      },
    ],
  });

  console.log('🚢 Creating Master Container, Quote Requests, and Active 11-Stage Shipments...');
  const masterCont = await prisma.masterContainer.create({
    data: {
      containerCode: 'VS-MCONT-2026-101',
      containerNumber: 'COSU6291048',
      sealNumber: 'CN-SEAL-88412',
      containerType: '40HC',
      maxCBM: 68.0,
      vesselName: 'COSCO SHIPPING GEMINI',
      voyageNumber: '042W',
      billOfLading: 'COSU98124021',
      originPort: 'Ningbo / Yiwu',
      destinationCountry: 'EG',
      destinationPort: 'ميناء الإسكندرية',
      currentStageIndex: 7,
      status: 'IN_TRANSIT',
      estimatedArrival: new Date(Date.now() + 9 * 86400000),
      notes: 'حاوية مجمعة أسبوعية رقم 101 من مستودع إيوو إلى الإسكندرية',
    },
  });

  const quote1 = await prisma.quoteRequest.create({
    data: {
      requestNumber: 'VS-REQ-2026-1001',
      userId: clientEg.id,
      clientName: 'أحمد محمد علي',
      clientPhone: '+201012345678',
      clientEmail: 'ahmed@trade.com',
      originCountry: 'الصين',
      destinationCountry: 'EG',
      supplierCity: 'إيوو (Yiwu)',
      supplierName: 'Yiwu Golden Dragon Trading Co.',
      supplierContact: 'WeChat: yiwu_dragon_88',
      destinationPort: 'ميناء الإسكندرية',
      domesticCity: 'العاشر من رمضان',
      domesticCourierId: courierEgFleet.id,
      shippingType: 'FCL (حاوية كاملة)',
      containerType: '40 قدم (40ft)',
      containerCount: 1,
      packageCount: 650,
      grossWeight: 14500,
      volumeCBM: 58.5,
      cargoType: 'أجهزة كهربائية وإكسسوارات إلكترونية',
      acidNumber: '2026041289123456789',
      needInspection: true,
      needInsurance: true,
      status: 'ACCEPTED',
      quotedPriceUSD: 3380,
      seaFreightCost: 2450,
      originCharges: 250,
      destCharges: 350,
      domesticDeliveryCost: 180,
      extraServicesCost: 150,
      estimatedTransitDays: '25 - 30 يوم',
      quoteNotes: 'يشمل رسوم الفحص وتوثيق الطرود والنقل الداخلي لمخزن العاشر',
      quotedAt: new Date(Date.now() - 20 * 86400000),
    },
  });

  await prisma.quoteRequest.create({
    data: {
      requestNumber: 'VS-REQ-2026-1002',
      userId: clientSa.id,
      clientName: 'فهد عبد الله العتيبي',
      clientPhone: '+966501234567',
      clientEmail: 'fahad@riyadhtrade.sa',
      originCountry: 'الصين',
      destinationCountry: 'SA',
      supplierCity: 'كوانزو (Guangzhou)',
      supplierName: 'Guangzhou Royal HoReCa',
      destinationPort: 'ميناء جدة الإسلامي',
      domesticCity: 'الرياض',
      shippingType: 'LCL (شحن جزئي)',
      packageCount: 95,
      grossWeight: 2400,
      volumeCBM: 11.5,
      cargoType: 'معدات وتجهيزات كافيهات ومطابخ فندقية',
      needInspection: true,
      needInsurance: true,
      status: 'QUOTED',
      quotedPriceUSD: 1580,
      seaFreightCost: 1100,
      originCharges: 140,
      destCharges: 220,
      extraServicesCost: 120,
      estimatedTransitDays: '18 - 22 يوم',
      quoteNotes: 'السعر شامل التجميع في كوانزو ومطابقة شهادة سابر السعودية',
      quotedAt: new Date(Date.now() - 2 * 86400000),
    },
  });

  const stagesDefs = [
    { index: 1, titleAr: 'تم استلام طلب الشحن', titleEn: 'Shipping Request Received', titleZh: '已收到货运申请', desc: 'تم تسجيل الشحنة واعتماد بيانات الحجز', loc: 'منصة فيجن الرقمية' },
    { index: 2, titleAr: 'تم تأكيد عرض السعر', titleEn: 'Quotation Confirmed', titleZh: '报价已确认', desc: 'تم قبول عرض السعر وإصدار كود الشحنة المعتمد', loc: 'إدارة العمليات' },
    { index: 3, titleAr: 'تم استلام البضاعة في الصين', titleEn: 'Cargo Received at China Hub', titleZh: '中国仓库已收货', desc: 'استلم مندوبنا البضاعة بمستودع التجميع في إيوو', loc: 'مستودع إيوو - الصين' },
    { index: 4, titleAr: 'البضاعة قيد الفحص والتجميع', titleEn: 'Inspection & Consolidation', titleZh: '货物验货与拼箱中', desc: 'تمت مطابقة الـ CBM والوزن القائم وتصوير سلامة الكراتين', loc: 'مستودع الفحص - إيوو' },
    { index: 5, titleAr: 'تم تجهيز الشحنة', titleEn: 'Shipment Prepared for Loading', titleZh: '货物包装封箱完毕', desc: 'تعبئة الحاوية ورص الطرود وإغلاق القفل الملاحي Seal', loc: 'ميناء نينغبو - الصين' },
    { index: 6, titleAr: 'تم الحجز والشحن البحري', titleEn: 'Booked & Loaded on Vessel', titleZh: '已配载装船', desc: 'تم الشحن على خط COSCO وإصدار بوليصة الشحن', loc: 'ميناء نينغبو' },
    { index: 7, titleAr: 'الشحنة في الطريق إلى ميناء الوصول', titleEn: 'Vessel in Transit', titleZh: '船舶航行中', desc: 'السفينة عبرت المحيط الهندي وتتجه نحو مضيق باب المندب والبحر الأحمر', loc: 'المسار الملاحي الدولي' },
    { index: 8, titleAr: 'وصلت الشحنة إلى الميناء الإقليمي', titleEn: 'Arrived at Destination Port', titleZh: '已抵达目的港', desc: 'رسو السفينة برصيف الحاويات وتفريغ الحاوية في ساحة الميناء', loc: 'ميناء الإسكندرية' },
    { index: 9, titleAr: 'الإجراءات الجمركية والتخليص', titleEn: 'Customs Clearance & Inspection', titleZh: '海关清关与查验中', desc: 'تقديم مستندات التخليص وسريان الفحص وإصدار إذن الإفراج', loc: 'الساحة الجمركية' },
    { index: 10, titleAr: 'جاهزة للاستلام أو مع الشحن الداخلي', titleEn: 'Handed to Domestic Courier / Ready', titleZh: '可提货或已交由本地派送', desc: 'تم الإفراج الجمركي وتسليم الشحنة لأسطول التوصيل الداخلي', loc: 'مركز التوزيع الإقليمي' },
    { index: 11, titleAr: 'تم تسليم الشحنة لباب العميل', titleEn: 'Shipment Delivered Successfully', titleZh: '货物已成功签收', desc: 'تم تسليم البضاعة وتوقيع إيصال الاستلام بنجاح', loc: 'مخزن العميل' },
  ];

  const shipment1 = await prisma.shipment.create({
    data: {
      trackingNumber: 'VS-2026-1001',
      quoteRequestId: quote1.id,
      userId: clientEg.id,
      masterContainerId: masterCont.id,
      clientName: 'أحمد محمد علي',
      clientPhone: '+201012345678',
      destinationCountry: 'EG',
      shippingType: 'FCL (حاوية كاملة)',
      containerType: '40 قدم (40ft)',
      containerNumber: 'COSU6291048',
      vesselName: 'COSCO SHIPPING GEMINI',
      voyageNumber: '042W',
      billOfLading: 'COSU98124021',
      acidNumber: '2026041289123456789',
      supplierCity: 'إيوو (Yiwu)',
      destinationPort: 'ميناء الإسكندرية',
      cargoDescription: 'أجهزة كهربائية وإكسسوارات إلكترونية',
      grossWeightKg: 14500,
      volumeCBM: 58.5,
      packagesCount: 650,
      currentStageIndex: 7,
      currentStatusText: 'الشحنة في الطريق إلى ميناء الوصول',
      estimatedArrival: new Date(Date.now() + 9 * 86400000),
      deliveryType: 'WAREHOUSE_DELIVERY',
      deliveryCity: 'العاشر من رمضان',
      warehouseAddress: 'مدينة العاشر من رمضان - المنطقة الصناعية الثالثة B4 - مخزن الأهرام',
      deliveryPhone: '+201012345678',
      deliveryCostUSD: 180,
      domesticCourierId: courierEgFleet.id,
      domesticStatus: 'ASSIGNED',
      totalAmountUSD: 3380,
      paidAmountUSD: 2000,
      paymentStatus: 'PARTIAL',
      createdAt: new Date(Date.now() - 18 * 86400000),
    },
  });

  for (const s of stagesDefs) {
    const isCompleted = s.index < 7;
    const isCurrent = s.index === 7;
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
        completedAt: isCompleted || isCurrent ? new Date(Date.now() - (18 - s.index * 2) * 86400000) : null,
        notes: isCurrent ? 'السفينة تبحر بسرعة 18.4 عقدة في البحر الأحمر باتجاه قناة السويس' : null,
      },
    });
  }

  // Second sample shipment VS-2026-1002 at Stage 10 with Domestic Courier Bosta AWB!
  const shipment2 = await prisma.shipment.create({
    data: {
      trackingNumber: 'VS-2026-1002',
      userId: clientEg.id,
      clientName: 'أحمد محمد علي',
      clientPhone: '+201012345678',
      destinationCountry: 'EG',
      shippingType: 'LCL (شحن جزئي)',
      containerNumber: 'MSCU4481920',
      vesselName: 'MSC AMELIA',
      voyageNumber: '118E',
      billOfLading: 'MEDU7741209',
      acidNumber: '2026039910293847561',
      supplierCity: 'شينزن (Shenzhen)',
      destinationPort: 'ميناء العين السخنة',
      cargoDescription: 'أقفال أبواب ذكية ومستلزمات سمارت هوم',
      grossWeightKg: 420,
      volumeCBM: 2.8,
      packagesCount: 28,
      currentStageIndex: 10,
      currentStatusText: 'جاهزة للاستلام أو مع الشحن الداخلي',
      deliveryType: 'WAREHOUSE_DELIVERY',
      deliveryCity: 'مدينة نصر - القاهرة',
      warehouseAddress: 'شارع عباس العقاد - المنطقة الأولى - مخزن الأهرام للأنظمة الذكية',
      deliveryPhone: '+201012345678',
      deliveryCostUSD: 38,
      domesticCourierId: courierBosta.id,
      domesticAwb: 'BST-99482011',
      domesticTrackingUrl: 'https://bosta.co/ar-eg/tracking-shipments?shipment-number=BST-99482011',
      domesticStatus: 'IN_TRANSIT',
      totalAmountUSD: 620,
      paidAmountUSD: 620,
      paymentStatus: 'PAID',
      createdAt: new Date(Date.now() - 29 * 86400000),
    },
  });

  for (const s of stagesDefs) {
    const isCompleted = s.index < 10;
    const isCurrent = s.index === 10;
    await prisma.shipmentStage.create({
      data: {
        shipmentId: shipment2.id,
        stageIndex: s.index,
        titleAr: s.titleAr,
        titleEn: s.titleEn,
        titleZh: s.titleZh,
        description: s.desc,
        location: isCurrent ? 'مركز توزيع بوسطة - القاهرة' : s.loc,
        isCompleted,
        isCurrent,
        completedAt: isCompleted || isCurrent ? new Date(Date.now() - (30 - s.index * 2.5) * 86400000) : null,
        notes: isCurrent ? 'تم تسليم الطرود لشركة بوسطة برقم بوليصة محلية BST-99482011 وجاري التوصيل لباب المخزن' : null,
      },
    });
  }

  await prisma.shipmentDocument.createMany({
    data: [
      {
        shipmentId: shipment1.id,
        title: 'بوليصة الشحن البحري الرسمية (Bill of Lading - B/L)',
        docType: 'BL',
        fileUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
        fileSize: '2.4 MB',
      },
      {
        shipmentId: shipment1.id,
        title: 'الفاتورة التجارية وكشف التعبئة (Invoice & Packing List)',
        docType: 'INVOICE',
        fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
        fileSize: '1.1 MB',
      },
      {
        shipmentId: shipment1.id,
        title: 'تقرير فحص وتصوير الكراتين في مستودع إيوو',
        docType: 'INSPECTION_PHOTO',
        fileUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
        fileSize: '4.8 MB',
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      actorName: admin.name,
      actorRole: 'ADMIN',
      action: 'SYSTEM_INITIALIZED',
      entityType: 'SETTING',
      summaryAr: 'تهيئة قاعدة البيانات الإقليمية (مصر، السعودية، الإمارات) وكتالوج الموردين وشركات التوصيل الداخلي',
    },
  });

  console.log('✅ Enterprise v2 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
