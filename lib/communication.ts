export interface CommunicationPayload {
  recipientName: string;
  recipientPhone: string;
  recipientEmail?: string;
  title: string;
  message: string;
  trackingNumber?: string;
  trackingUrl?: string;
  amountUSD?: number;
}

/**
 * Generates an official WhatsApp Click-to-Chat URL with pre-filled message
 * formatted for Egyptian merchants (+20)
 */
export function generateWhatsAppLink(phone: string, text: string): string {
  // Clean phone number to international format
  let cleanPhone = phone.replace(/[^0-9]/g, '');
  if (cleanPhone.startsWith('01')) {
    cleanPhone = '20' + cleanPhone.substring(1);
  } else if (!cleanPhone.startsWith('20') && cleanPhone.startsWith('1')) {
    cleanPhone = '20' + cleanPhone;
  }
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * Prepares professional WhatsApp notification message templates
 */
export function buildWhatsAppMessage(type: 'QUOTE' | 'BOOKED' | 'STAGE' | 'DELIVERY', data: any): string {
  const brandHeader = `🚢 *شركة فيجن للشحن البحري (الصين ➔ مصر)*\n────────────────────\n`;
  const footer = `\n────────────────────\n🔗 تتبع شحنتك لحظياً: ${data.trackingUrl || 'http://localhost:3000/track'}\n📞 خدمة العملاء: +201000000001`;

  switch (type) {
    case 'QUOTE':
      return `${brandHeader}عزيزنا العميل *${data.clientName}*،\nتم إصدار عرض سعر رسمي لطلبك رقم: *${data.requestNumber}*\n💰 الإجمالي: *$${data.totalUSD?.toLocaleString()} USD*\n⏱️ المدة التقديرية: *${data.transitDays || '28 يوم'}*\n${footer}`;

    case 'BOOKED':
      return `${brandHeader}تهانينا *${data.clientName}*، تم تأكيد حجز شحنتك رسمياً!\n📦 رقم الشحنة: *${data.trackingNumber}*\n⚓ المسار: *${data.originCity} ➔ ${data.destinationPort}*\n🚢 خط الملاحة: *${data.vesselName || 'COSCO/Maersk'}*\n${footer}`;

    case 'STAGE':
      return `${brandHeader}تحديث جديد لشحنتك *${data.trackingNumber}*:\n📍 المرحلة: *${data.stageTitle}*\n📌 ملاحظات: *${data.stageNotes || 'تم استكمال المرحلة بنجاح'}*\n${footer}`;

    case 'DELIVERY':
      return `${brandHeader}بشرى سارة *${data.clientName}*!\nشحنتك رقم *${data.trackingNumber}* جاهزة للتسليم / التوصيل إلى مخزنك بمصر.\n${footer}`;

    default:
      return `${brandHeader}تحديث جديد بخصوص شحنتك لدى فيجن للشحن البحري.\n${footer}`;
  }
}

/**
 * Generates branded HTML Transactional Email Template
 */
export function buildHtmlEmailTemplate(title: string, contentHtml: string, actionUrl?: string, actionText?: string): string {
  return `
  <!DOCTYPE html>
  <html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; direction: rtl; }
      .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; }
      .header { background: #0A1D37; padding: 30px 20px; text-align: center; color: #ffffff; }
      .logo { font-size: 24px; font-weight: 900; letter-spacing: 1px; color: #ffffff; }
      .gold { color: #D4AF37; }
      .body { padding: 30px; color: #1e293b; line-height: 1.6; }
      .button { display: inline-block; padding: 14px 28px; background: #D4AF37; color: #0A1D37; font-weight: bold; text-decoration: none; border-radius: 12px; margin-top: 20px; font-size: 14px; }
      .footer { background: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <div class="logo">VISION <span class="gold">SHIPPING</span></div>
        <p style="margin: 5px 0 0; font-size: 12px; color: #cbd5e1;">من الصين إلى مصر .. شحنتك بأمان</p>
      </div>
      <div class="body">
        <h2 style="color: #0A1D37; margin-top: 0;">${title}</h2>
        ${contentHtml}
        ${actionUrl ? `<div style="text-align: center;"><a href="${actionUrl}" class="button">${actionText || 'عرض التفاصيل'}</a></div>` : ''}
      </div>
      <div class="footer">
        <p>© ${new Date().getFullYear()} فيجن للشحن البحري الدولي. جميع الحقوق محفوظة.</p>
        <p>خدمة العملاء في مصر والصين: +20 100 000 0001</p>
      </div>
    </div>
  </body>
  </html>
  `;
}
