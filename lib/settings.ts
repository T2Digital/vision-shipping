import { prisma } from '@/lib/prisma';

export const DEFAULT_SYSTEM_SETTINGS: Record<
  string,
  { value: string; group: string; description: string; isSecret?: boolean }
> = {
  // Payment & Paymob Controls
  paymob_enabled: {
    value: 'false',
    group: 'PAYMENT',
    description: 'إظهار وتفعيل بوابة الدفع الإلكتروني Paymob للعملاء',
  },
  paymob_mode: {
    value: 'TEST',
    group: 'PAYMENT',
    description: 'وضع بوابة Paymob (TEST للتجربة / LIVE للإنتاج الفعلي)',
  },
  paymob_region: {
    value: 'EG',
    group: 'PAYMENT',
    description: 'نطاق حساب Paymob الرئيسي (EG مصر / SA السعودية / AE الإمارات)',
  },
  paymob_api_key: {
    value: '',
    group: 'PAYMENT',
    description: 'Paymob API Key',
    isSecret: true,
  },
  paymob_secret_key: {
    value: '',
    group: 'PAYMENT',
    description: 'Paymob Secret Key (Unified Checkout)',
    isSecret: true,
  },
  paymob_public_key: {
    value: '',
    group: 'PAYMENT',
    description: 'Paymob Public Key',
  },
  paymob_integration_id: {
    value: '',
    group: 'PAYMENT',
    description: 'Paymob Card Integration ID',
  },
  paymob_iframe_id: {
    value: '',
    group: 'PAYMENT',
    description: 'Paymob Iframe ID',
  },
  paymob_hmac_secret: {
    value: '',
    group: 'PAYMENT',
    description: 'Paymob HMAC Secret للتحقق من إشعارات الدفع',
    isSecret: true,
  },
  bank_transfer_enabled: {
    value: 'true',
    group: 'PAYMENT',
    description: 'تفعيل الدفع عبر التحويل البنكي وإنستاباي مع رفع الإيصال',
  },
  cod_local_stock_enabled: {
    value: 'true',
    group: 'PAYMENT',
    description: 'تفعيل الدفع عند الاستلام لمنتجات المخزون المحلي المتوفرة',
  },
  instapay_address: {
    value: 'visionshipping@instapay',
    group: 'PAYMENT',
    description: 'عنوان الدفع السريع عبر إنستاباي (InstaPay IPA)',
  },
  bank_details_ar: {
    value:
      'البنك التجاري الدولي (CIB) - باسم شركة فيجن للشحن والتجارة الدولية | رقم الحساب: 100058294011 | سويفت: CIBEEGCX',
    group: 'PAYMENT',
    description: 'بيانات الحسابات البنكية المعتمدة للتحويل',
  },

  // Regional Currency Exchange Rates (vs 1 USD)
  rate_usd_to_egp: {
    value: '50.25',
    group: 'CURRENCY',
    description: 'سعر صرف الدولار مقابل الجنيه المصري (EGP)',
  },
  rate_usd_to_sar: {
    value: '3.75',
    group: 'CURRENCY',
    description: 'سعر صرف الدولار مقابل الريال السعودي (SAR)',
  },
  rate_usd_to_aed: {
    value: '3.67',
    group: 'CURRENCY',
    description: 'سعر صرف الدولار مقابل الدرهم الإماراتي (AED)',
  },
  rate_usd_to_cny: {
    value: '7.24',
    group: 'CURRENCY',
    description: 'سعر صرف الدولار مقابل اليوان الصيني (CNY)',
  },

  // China Warehouses (Chinese Addresses for Suppliers)
  warehouse_yiwu_zh: {
    value:
      '收货人: VISION仓-{MARK} | 地址: 浙江省义乌市稠北街道宗泽北路515号 VISION国际物流集运仓 (请务必在外箱写明唛头: {MARK}) | 电话: +86 138-5790-8801',
    group: 'WAREHOUSES',
    description: 'عنوان مستودع إيوو (Yiwu) باللغة الصينية للموردين',
  },
  warehouse_guangzhou_zh: {
    value:
      '收货人: VISION仓-{MARK} | 地址: 广东省广州市白云区石井大道大冈国际物流园B栋12号 (外箱唛头: {MARK}) | 电话: +86 139-2210-9902',
    group: 'WAREHOUSES',
    description: 'عنوان مستودع كوانزو (Guangzhou) باللغة الصينية للموردين',
  },
  warehouse_shenzhen_zh: {
    value:
      '收货人: VISION仓-{MARK} | 地址: 广东省深圳市宝安区福永街道国际物流中心C区8号仓 (外箱唛头: {MARK}) | 电话: +86 137-1450-7703',
    group: 'WAREHOUSES',
    description: 'عنوان مستودع شينزن للإلكترونيات (Shenzhen) باللغة الصينية',
  },

  // WhatsApp & Company Info
  whatsapp_bot_enabled: {
    value: 'true',
    group: 'WHATSAPP',
    description: 'تفعيل الإشعارات التلقائية عبر بوت واتساب الشركة (Baileys)',
  },
  company_whatsapp: {
    value: '+201000000001',
    group: 'COMPANY',
    description: 'رقم واتساب خدمة العملاء الرسمي',
  },
  sea_freight_rate_cbm_eg: {
    value: '145',
    group: 'COMPANY',
    description: 'متوسط سعر شحن المتر المكعب LCL للصين -> مصر (USD)',
  },
  sea_freight_rate_cbm_sa: {
    value: '130',
    group: 'COMPANY',
    description: 'متوسط سعر شحن المتر المكعب LCL للصين -> السعودية (USD)',
  },
  sea_freight_rate_cbm_ae: {
    value: '115',
    group: 'COMPANY',
    description: 'متوسط سعر شحن المتر المكعب LCL للصين -> الإمارات (USD)',
  },
};

export async function getSettingsMap(includeSecrets: boolean = false): Promise<Record<string, string>> {
  const result: Record<string, string> = {};

  // Populate defaults first
  for (const [key, meta] of Object.entries(DEFAULT_SYSTEM_SETTINGS)) {
    if (!includeSecrets && meta.isSecret) continue;
    result[key] = meta.value;
  }

  try {
    const dbSettings = await prisma.systemSetting.findMany();
    for (const row of dbSettings) {
      const meta = DEFAULT_SYSTEM_SETTINGS[row.key];
      if (!includeSecrets && meta?.isSecret) continue;
      result[row.key] = row.value;
    }
  } catch (err) {
    console.error('Settings read fallback to defaults:', err);
  }

  return result;
}

export async function upsertSettings(updates: Record<string, string>): Promise<void> {
  for (const [key, value] of Object.entries(updates)) {
    const meta = DEFAULT_SYSTEM_SETTINGS[key];
    await prisma.systemSetting.upsert({
      where: { key },
      update: { value: String(value) },
      create: {
        key,
        value: String(value),
        group: meta?.group || 'GENERAL',
        description: meta?.description || null,
      },
    });
  }
}

export function convertUsdToRegional(
  amountUSD: number,
  countryOrCurrency: string,
  settings: Record<string, string>
): { currency: string; rate: number; amountLocal: number } {
  const code = countryOrCurrency.toUpperCase();
  if (code === 'SA' || code === 'SAR') {
    const rate = parseFloat(settings.rate_usd_to_sar || '3.75') || 3.75;
    return { currency: 'SAR', rate, amountLocal: Math.round(amountUSD * rate * 100) / 100 };
  }
  if (code === 'AE' || code === 'AED') {
    const rate = parseFloat(settings.rate_usd_to_aed || '3.67') || 3.67;
    return { currency: 'AED', rate, amountLocal: Math.round(amountUSD * rate * 100) / 100 };
  }
  if (code === 'USD') {
    return { currency: 'USD', rate: 1, amountLocal: Math.round(amountUSD * 100) / 100 };
  }
  const rate = parseFloat(settings.rate_usd_to_egp || '50.25') || 50.25;
  return { currency: 'EGP', rate, amountLocal: Math.round(amountUSD * rate * 100) / 100 };
}
