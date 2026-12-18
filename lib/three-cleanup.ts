import * as THREE from 'three';

/**
 * Safely disposes all Three.js geometries, materials, textures, and releases
 * the underlying WebGL context so browsers (especially mobile & headless GPUs)
 * never exhaust or block WebGL contexts during SPA route transitions or re-renders.
 */
export function disposeThreeScene(scene: THREE.Scene | null, renderer: THREE.WebGLRenderer | null) {
  try {
    if (scene) {
      scene.traverse((obj: any) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') {
          obj.geometry.dispose();
        }
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m: any) => {
            if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
            if (typeof m.dispose === 'function') m.dispose();
          });
        }
      });
    }
  } catch {}

  try {
    if (renderer) {
      renderer.dispose();
      const gl = renderer.getContext?.();
      const loseExt = gl?.getExtension?.('WEBGL_lose_context');
      if (loseExt) {
        loseExt.loseContext();
      } else if (typeof (renderer as any).forceContextLoss === 'function') {
        (renderer as any).forceContextLoss();
      }
    }
  } catch {}
}

const EXACT_EN_TRANSLATIONS: Record<string, string> = {
  // Courier SLAs
  '24 - 48 ساعة من الإفراج الجمركي': '24 - 48h post customs release',
  '1 - 3 أيام عمل': '1 - 3 Business Days',
  '2 - 4 أيام عمل': '2 - 4 Business Days',
  '24 ساعة داخل الإمارات': '24h Across UAE',
  '1 - 2 يوم': '1 - 2 Days',
  '1 - 3 أيام': '1 - 3 Days',
  '2 - 4 أيام': '2 - 4 Days',
  '24 - 48 ساعة': '24 - 48 Hours',

  // Courier Coverage Zones
  'القاهرة الكبرى، العاشر من رمضان، 6 أكتوبر، الإسكندرية، السخنة، المحلة، دمياط':
    'Greater Cairo, 10th of Ramadan, 6th of October, Alexandria, Sokhna & Damietta',
  'جميع محافظات جمهورية مصر العربية (27 محافظة)':
    'All 27 Egyptian Governorates — Direct Doorstep & Warehouse Delivery',
  'الرياض، جدة، الدمام، الخبر، مكة، المدينة، القصيم وكافة مدن المملكة':
    'Riyadh, Jeddah, Dammam, Khobar, Makkah, Madinah, Qassim & All KSA Cities',
  'ميناء جدة الإسلامي وميناء الملك عبد العزيز بالدمام إلى كافة مستودعات المملكة':
    'Jeddah Islamic Port & Dammam Port Direct to All KSA Commercial Warehouses',
  'دبي، جبل علي، أبوظبي، الشارقة، عجمان، رأس الخيمة، الفجيرة':
    'Dubai, Jebel Ali, Abu Dhabi, Sharjah, Ajman, Ras Al Khaimah & Fujairah',

  // Seeded Product Descriptions
  'انفرتر هجين عالي الكفاءة مزود بشاشة لمس وربط Wi-Fi، متوافق مع بطاريات الليثيوم، معتمد بفسح سابر السعودي والمواصفات المصرية والإماراتية.':
    'High-efficiency hybrid MPPT solar inverter with touch display & Wi-Fi telemetry, LiFePO4 battery compatible, SABER & CE certified.',
  'ماكينة قهوة احترافية للكافيهات والفنادق بغلاية مزدوجة من النحاس النقي ومضخة إيطالية 15 بار مع تحكم رقمي بدرجة الحرارة.':
    'Commercial 2-group HoReCa espresso machine featuring dual pure-copper boilers, Italian 15-bar rotary pump, and PID temperature control.',
  'قفل ذكي فائق الأمان يدعم بصمة الوجه 3D، بصمة الإصبع، تطبيق الموبايل، وكاميرا مراقبة مدمجة ببطارية ليثيوم تدوم 8 أشهر.':
    'Ultra-secure 3D facial recognition smart lock with biometric fingerprint, mobile app intercom, HD camera, and 8-month lithium battery.',
  'طقم مقاولات وصيانة احترافي بمحرك بدون شربون (Brushless) عالي العزم مع بطاريتين 4.0Ah وشاحن سريع.':
    'Heavy-duty contractor brushless 21V cordless drill & impact kit with dual 4.0Ah Li-ion batteries and rapid charger.',
  'كشاف إضاءة خارجية للمصانع والمزارع والمنتجعات مزود بلوح شمسي مونو كريستال وحساس حركة ذكي.':
    'Industrial IP67 waterproof 400W all-in-one monocrystalline solar floodlight with smart radar motion sensor.',
  'ماكينة تعبئة وتغليف أوتوماتيكية بالكامل من الإستانلس الغذائي 304 لتعبئة البن، البهارات، والمكسرات بدقة وزنية رقمية.':
    'Food-grade 304 stainless steel fully automatic vertical weighing & packaging machine for coffee, spices, nuts, and granules.',

  // Ports, Cities, Shipping Modes & Clients
  'ميناء الإسكندرية': 'Alexandria Port, Egypt',
  'ميناء العين السخنة': 'Ain Sokhna Port, Egypt',
  'ميناء دمياط': 'Damietta Port, Egypt',
  'ميناء بورسعيد': 'Port Said, Egypt',
  'ميناء جدة الإسلامي': 'Jeddah Islamic Port, KSA',
  'ميناء الملك عبد العزيز بالدمام': 'King Abdulaziz Port, Dammam',
  'ميناء جبل علي - دبي': 'Jebel Ali Port, Dubai',
  'FCL (حاوية كاملة)': 'FCL (Full Container Load)',
  'LCL (شحن جزئي)': 'LCL (Consolidated Cargo)',
  '40 قدم (40ft)': '40ft Standard Container',
  '20 قدم (20ft)': '20ft Standard Container',
  'إيوو (Yiwu)': 'Yiwu',
  'كوانزو (Guangzhou)': 'Guangzhou',
  'شينزن (Shenzhen)': 'Shenzhen',
  'نينغبو (Ningbo)': 'Ningbo',
  'أحمد محمد علي': 'Ahmed Mohamed Ali',
  'فهد عبد العزيز القحطاني': 'Fahad Al-Qahtani',
  'أجهزة كهربائية وإكسسوارات إلكترونية': 'Electrical Appliances & Electronic Accessories',
  'أقفال أبواب ذكية ومستلزمات سمارت هوم': '3D Smart Door Locks & Home Automation Hardware',
  'معدات وتجهيزات كافيهات ومطابخ فندقية': 'Commercial HoReCa & Cafe Equipment',

  // Seeded Stage Locations, Notes & Documents
  'منصة فيجن الرقمية': 'VISION Digital Platform',
  'إدارة العمليات': 'Operations Command Desk',
  'مستودع إيوو - الصين': 'Yiwu Consolidation Hub, China',
  'مستودع الفحص - إيوو': 'Yiwu QC & Inspection Hub, China',
  'ميناء نينغبو - الصين': 'Ningbo-Zhoushan Port, China',
  'ميناء نينغبو': 'Ningbo Port, China',
  'المسار الملاحي الدولي': 'International Red Sea Corridor',
  'الساحة الجمركية': 'Port Customs Terminal',
  'مركز التوزيع الإقليمي': 'Regional Distribution Hub',
  'مركز توزيع بوسطة - القاهرة': 'Bosta Distribution Hub, Cairo',
  'مخزن العميل': 'Client Warehouse Doorstep',
  'السفينة تبحر بسرعة 18.4 عقدة في البحر الأحمر باتجاه قناة السويس':
    'Vessel cruising at 18.4 knots across the Red Sea approaching the Suez Canal.',
  'تم تسليم الطرود لشركة بوسطة برقم بوليصة محلية BST-99482011 وجاري التوصيل لباب المخزن':
    'Handed over to Bosta Courier under Domestic AWB #BST-99482011 — en route to warehouse doorstep.',
  'بوليصة الشحن البحري الرسمية (Bill of Lading - B/L)': 'Official Ocean Bill of Lading (B/L)',
  'الفاتورة التجارية وكشف التعبئة (Invoice & Packing List)': 'Commercial Invoice & Packing List',
  'تقرير فحص وتصوير الكراتين في مستودع إيوو': 'Yiwu Hub Carton Quality & Stuffing Photo Report',
};

/**
 * Translates seeded Arabic/bilingual logistics strings when viewing in English/Chinese.
 */
export function localizeLogisticsText(
  raw: string | undefined | null,
  lang: string,
  kind: 'product' | 'sla' | 'zone' | 'general' = 'product'
): string {
  if (!raw) return '';
  if (lang === 'ar') return raw;

  const trimmed = raw.trim();
  if (EXACT_EN_TRANSLATIONS[trimmed]) {
    return EXACT_EN_TRANSLATIONS[trimmed];
  }

  // Strip Arabic text inside parentheses e.g. "Shenzhen (شينزن)" -> "Shenzhen"
  const cleaned = trimmed
    .replace(/\s*\([^)]*[\u0600-\u06FF][^)]*\)/g, '')
    .replace(/[\u0600-\u06FF]+\s*\(([^)]+)\)/g, '$1')
    .trim();

  // If any Arabic script still remains (custom user-entered Arabic text viewed in English mode)
  if (/[\u0600-\u06FF]/.test(cleaned)) {
    if (kind === 'sla') return '1 - 3 Business Days';
    if (kind === 'zone') return 'Nationwide Port-to-Warehouse & Commercial Doorstep Coverage';
    if (kind === 'general') {
      // Translate common scanner/governance audit stamp prefix cleanly
      if (cleaned.includes('موثق بمسح الكود')) {
        return cleaned
          .replace(/📷\s*\[موثق بمسح الكود\]\s*/g, '📷 [Verified Barcode Scan] ')
          .replace(/[\u0600-\u06FF]+/g, '')
          .trim() || '📷 [Verified Barcode Scan] Milestone confirmed by operations.';
      }
      return 'Verified milestone update logged by VISION Operations.';
    }
    return 'Export-grade verified factory specification under VISION quality inspection & sea-to-door warranty.';
  }

  return cleaned || trimmed;
}
