import crypto from 'crypto';
import { getSettingsMap } from '@/lib/settings';

const PAYMOB_HOSTS: Record<string, string> = {
  EG: 'https://accept.paymob.com',
  SA: 'https://ksa.paymob.com',
  AE: 'https://uae.paymob.com',
};

export interface PaymobCheckoutInput {
  transactionRef: string;
  amountLocal: number;
  currency: string; // EGP, SAR, AED
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  appBaseUrl: string;
}

export interface PaymobCheckoutResult {
  success: boolean;
  isSimulated: boolean;
  paymentUrl: string;
  paymobOrderId?: string;
  paymobIntentionId?: string;
  error?: string;
}

export async function createPaymobCheckoutSession(
  input: PaymobCheckoutInput
): Promise<PaymobCheckoutResult> {
  const settings = await getSettingsMap(true);

  if (settings.paymob_enabled !== 'true') {
    return {
      success: false,
      isSimulated: false,
      paymentUrl: '',
      error: 'الدفع الإلكتروني عبر Paymob متوقف حالياً من إعدادات الإدارة. يرجى استخدام التحويل البنكي.',
    };
  }

  const region = (settings.paymob_region || 'EG').toUpperCase();
  const baseUrl = PAYMOB_HOSTS[region] || PAYMOB_HOSTS.EG;
  const amountCents = Math.max(100, Math.round(input.amountLocal * 100));

  const nameParts = (input.customerName || 'Vision Client').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Vision';
  const lastName = nameParts.slice(1).join(' ') || 'Client';

  // Path A: Modern Paymob Unified Checkout (Intention API v1) if Secret & Public keys exist
  if (settings.paymob_secret_key && settings.paymob_public_key && settings.paymob_integration_id) {
    try {
      const res = await fetch(`${baseUrl}/v1/intention/`, {
        method: 'POST',
        headers: {
          Authorization: `Token ${settings.paymob_secret_key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountCents,
          currency: input.currency,
          payment_methods: [parseInt(settings.paymob_integration_id, 10)],
          special_reference: input.transactionRef,
          billing_data: {
            first_name: firstName,
            last_name: lastName,
            email: input.customerEmail || 'client@vision-shipping.com',
            phone_number: input.customerPhone || '+201000000000',
            country: region,
            city: 'Cairo',
            street: 'Port Gate',
            building: '1',
            floor: '1',
            apartment: '1',
          },
          redirection_url: `${input.appBaseUrl}/portal?payment_ref=${encodeURIComponent(input.transactionRef)}`,
          notification_url: `${input.appBaseUrl}/api/payments/paymob/webhook`,
        }),
      });

      const data = await res.json();
      if (res.ok && data.client_secret) {
        return {
          success: true,
          isSimulated: false,
          paymobIntentionId: data.id,
          paymentUrl: `${baseUrl}/unifiedcheckout/?publicKey=${encodeURIComponent(
            settings.paymob_public_key
          )}&clientSecret=${encodeURIComponent(data.client_secret)}`,
        };
      }
    } catch (err: any) {
      console.error('Paymob Intention API error:', err);
    }
  }

  // Path B: Classic Paymob Accept Iframe Flow (API Key + Integration ID + Iframe ID)
  if (settings.paymob_api_key && settings.paymob_integration_id && settings.paymob_iframe_id) {
    try {
      // Step 1: Auth Token
      const authRes = await fetch(`${baseUrl}/api/auth/tokens`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: settings.paymob_api_key }),
      });
      const authData = await authRes.json();
      if (!authData.token) throw new Error('فشل المصادقة مع مفتاح Paymob API');

      // Step 2: Register Order
      const orderRes = await fetch(`${baseUrl}/api/ecommerce/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auth_token: authData.token,
          delivery_needed: 'false',
          amount_cents: String(amountCents),
          currency: input.currency,
          merchant_order_id: input.transactionRef,
          items: [],
        }),
      });
      const orderData = await orderRes.json();
      if (!orderData.id) throw new Error('فشل إنشاء طلب الدفع في Paymob');

      // Step 3: Payment Key
      const keyRes = await fetch(`${baseUrl}/api/acceptance/payment_keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auth_token: authData.token,
          amount_cents: String(amountCents),
          expiration: 3600,
          order_id: orderData.id,
          billing_data: {
            apartment: 'NA',
            email: input.customerEmail || 'client@vision-shipping.com',
            floor: 'NA',
            first_name: firstName,
            street: 'NA',
            building: 'NA',
            phone_number: input.customerPhone || '+201000000000',
            shipping_method: 'NA',
            postal_code: 'NA',
            city: 'Cairo',
            country: region,
            last_name: lastName,
            state: 'NA',
          },
          currency: input.currency,
          integration_id: parseInt(settings.paymob_integration_id, 10),
        }),
      });
      const keyData = await keyRes.json();
      if (!keyData.token) throw new Error('فشل استخراج رمز الدفع من Paymob');

      return {
        success: true,
        isSimulated: false,
        paymobOrderId: String(orderData.id),
        paymentUrl: `${baseUrl}/api/acceptance/iframes/${settings.paymob_iframe_id}?payment_token=${keyData.token}`,
      };
    } catch (err: any) {
      return {
        success: false,
        isSimulated: false,
        paymentUrl: '',
        error: err.message || 'تعذر الاتصال ببوابة Paymob الحية',
      };
    }
  }

  // Path C: Sandbox / Test Mode Simulator (when Paymob is enabled in TEST mode before merchant keys are inserted)
  if (settings.paymob_mode === 'TEST') {
    const simulatedOrderId = `SIM_${Date.now()}`;
    return {
      success: true,
      isSimulated: true,
      paymobOrderId: simulatedOrderId,
      paymentUrl: `/api/payments/paymob/simulate?ref=${encodeURIComponent(
        input.transactionRef
      )}&amount=${input.amountLocal}&currency=${input.currency}`,
    };
  }

  return {
    success: false,
    isSimulated: false,
    paymentUrl: '',
    error: 'يرجى استكمال إدخال مفاتيح ربط Paymob الحية من إعدادات لوحة التحكم.',
  };
}

export function verifyPaymobHmac(obj: Record<string, any>, receivedHmac: string, hmacSecret: string): boolean {
  if (!hmacSecret || !receivedHmac) return false;

  const fields = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    obj.order?.id ?? obj.order,
    obj.owner,
    obj.pending,
    obj.source_data?.pan ?? '',
    obj.source_data?.sub_type ?? '',
    obj.source_data?.type ?? '',
    obj.success,
  ];

  const concatenated = fields.map((v) => (v === undefined || v === null ? '' : String(v))).join('');
  const calculated = crypto.createHmac('sha512', hmacSecret).update(concatenated).digest('hex');
  return calculated === receivedHmac;
}
