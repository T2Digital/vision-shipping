import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getRequestSession, requireAuth, requireStaff } from '@/lib/api-guard';
import { getSettingsMap, convertUsdToRegional } from '@/lib/settings';
import { createPaymobCheckoutSession } from '@/lib/paymob';
import { SHIPPING_STAGES } from '@/lib/stages';
import { recordAuditLog } from '@/lib/audit';
import { sendAutomatedWhatsApp } from '@/lib/whatsapp-baileys';

export const dynamic = 'force-dynamic';

function resolveUnitPrice(product: any, qty: number): number {
  let unitPrice = product.basePriceUSD;
  if (product.tierPricingJson) {
    try {
      const tiers = JSON.parse(product.tierPricingJson) as Array<{ minQty: number; priceUSD: number }>;
      const sorted = [...tiers].sort((a, b) => b.minQty - a.minQty);
      const match = sorted.find((t) => qty >= t.minQty);
      if (match) unitPrice = match.priceUSD;
    } catch {
      // keep basePriceUSD
    }
  }
  return unitPrice;
}

const DEFAULT_COUNTRY_PORTS: Record<string, string> = {
  EG: 'ميناء العين السخنة / الإسكندرية',
  SA: 'ميناء جدة الإسلامي',
  AE: 'ميناء جبل علي - دبي',
};

export async function GET(request: Request) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const { searchParams } = new URL(request.url);
    const country = searchParams.get('country');
    const status = searchParams.get('status');

    const where: any = {};
    if (session.role === 'CLIENT') {
      where.userId = session.id;
    }
    if (country) where.countryCode = country.toUpperCase();
    if (status) where.status = status;

    const orders = await prisma.productOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            product: { select: { id: true, titleAr: true, titleEn: true, imagesJson: true, supplier: { select: { nameAr: true, city: true } } } },
          },
        },
        domesticCourier: { select: { id: true, nameAr: true, nameEn: true, estimatedDays: true } },
        linkedShipment: { select: { id: true, trackingNumber: true, currentStageIndex: true, currentStatusText: true } },
        user: { select: { name: true, phone: true, shippingMark: true } },
      },
    });

    return NextResponse.json({ success: true, orders });
  } catch (error: any) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = getRequestSession(request);
    const body = await request.json();

    const {
      items, // [{ productId, quantity }]
      clientName,
      clientPhone,
      clientWhatsapp,
      clientEmail,
      countryCode = 'EG',
      city,
      deliveryAddress,
      fulfillmentMode = 'CHINA_IMPORT', // LOCAL_STOCK | CHINA_IMPORT
      domesticCourierId,
      paymentMethod = 'BANK_TRANSFER', // PAYMOB | BANK_TRANSFER | INSTAPAY | COD
      receiptFileUrl,
      notes,
    } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: 'سلة الطلبات فارغة' }, { status: 400 });
    }

    if (!clientName || !clientPhone || !city || !deliveryAddress) {
      return NextResponse.json(
        { success: false, error: 'يرجى استكمال بيانات المستلم والعنوان بالتفصيل' },
        { status: 400 }
      );
    }

    const cleanCountry = ['EG', 'SA', 'AE'].includes(countryCode.toUpperCase())
      ? countryCode.toUpperCase()
      : 'EG';

    const settings = await getSettingsMap(true);

    if (paymentMethod === 'PAYMOB' && settings.paymob_enabled !== 'true') {
      return NextResponse.json(
        { success: false, error: 'الدفع عبر Paymob غير مفعل حالياً، يرجى اختيار التحويل البنكي أو الدفع عند الاستلام' },
        { status: 400 }
      );
    }

    let subtotalUSD = 0;
    let totalWeightKg = 0;
    let totalCBM = 0;
    const preparedItems: Array<{
      productId: string;
      productTitle: string;
      sku: string;
      quantity: number;
      unitPriceUSD: number;
      totalPriceUSD: number;
      totalWeightKg: number;
      totalCBM: number;
    }> = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product) {
        return NextResponse.json({ success: false, error: 'أحد المنتجات المختارة غير متاح' }, { status: 404 });
      }
      const qty = Math.max(1, parseInt(item.quantity) || product.moq || 1);
      const unitPrice = resolveUnitPrice(product, qty);
      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      const lineWeight = Math.round(product.unitWeightKg * qty * 100) / 100;
      const lineCBM = Math.round(product.unitVolumeCBM * qty * 1000) / 1000;

      subtotalUSD += lineTotal;
      totalWeightKg += lineWeight;
      totalCBM += lineCBM;

      preparedItems.push({
        productId: product.id,
        productTitle: product.titleAr,
        sku: product.sku,
        quantity: qty,
        unitPriceUSD: unitPrice,
        totalPriceUSD: lineTotal,
        totalWeightKg: lineWeight,
        totalCBM: lineCBM,
      });
    }

    // Calculate Sea Freight & Customs if imported from China
    let seaFreightUSD = 0;
    let customsClearanceUSD = 0;
    if (fulfillmentMode === 'CHINA_IMPORT') {
      const cbmRateKey =
        cleanCountry === 'SA'
          ? 'sea_freight_rate_cbm_sa'
          : cleanCountry === 'AE'
          ? 'sea_freight_rate_cbm_ae'
          : 'sea_freight_rate_cbm_eg';
      const ratePerCbm = parseFloat(settings[cbmRateKey] || '140') || 140;
      seaFreightUSD = Math.max(45, Math.round(Math.max(0.3, totalCBM) * ratePerCbm * 100) / 100);
      customsClearanceUSD = Math.round(subtotalUSD * 0.08 * 100) / 100; // 8% estimated handling/clearance
    }

    // Calculate Domestic Last-Mile Delivery Fee
    let domesticDeliveryUSD = 12;
    if (domesticCourierId) {
      const courier = await prisma.domesticCourier.findUnique({ where: { id: domesticCourierId } });
      if (courier) {
        domesticDeliveryUSD =
          Math.round(
            (courier.baseFeeUSD +
              Math.max(totalWeightKg * courier.ratePerKgUSD, totalCBM * courier.ratePerCbmUSD)) *
              100
          ) / 100;
      }
    }

    const totalAmountUSD =
      Math.round((subtotalUSD + seaFreightUSD + customsClearanceUSD + domesticDeliveryUSD) * 100) / 100;
    const regional = convertUsdToRegional(totalAmountUSD, cleanCountry, settings);

    // If CHINA_IMPORT, automatically initialize a linked 11-Stage Sea Shipment!
    let linkedShipmentId: string | null = null;
    let generatedTrackingNumber: string | null = null;

    if (fulfillmentMode === 'CHINA_IMPORT') {
      const shCount = await prisma.shipment.count();
      generatedTrackingNumber = `VS-${new Date().getFullYear()}-${1001 + shCount}`;
      const newShipment = await prisma.shipment.create({
        data: {
          trackingNumber: generatedTrackingNumber,
          userId: session?.id || null,
          clientName,
          clientPhone,
          destinationCountry: cleanCountry,
          shippingType: totalCBM >= 15 ? 'FCL (حاوية كاملة)' : 'LCL (توريد متجر مجمّع)',
          supplierCity: 'مستودع التوريد الموحد - الصين',
          destinationPort: DEFAULT_COUNTRY_PORTS[cleanCountry] || DEFAULT_COUNTRY_PORTS.EG,
          cargoDescription: `طلب توريد منتجات معتمدة (${preparedItems.length} أصناف)`,
          grossWeightKg: totalWeightKg,
          volumeCBM: totalCBM,
          packagesCount: preparedItems.reduce((acc, i) => acc + i.quantity, 0),
          currentStageIndex: 1,
          currentStatusText: 'تم استلام طلب التوريد والشحن من المتجر',
          deliveryType: 'WAREHOUSE_DELIVERY',
          deliveryCity: city,
          warehouseAddress: deliveryAddress,
          deliveryPhone: clientPhone,
          deliveryCostUSD: domesticDeliveryUSD,
          domesticCourierId: domesticCourierId || null,
          totalAmountUSD,
          paidAmountUSD: 0,
          paymentStatus: receiptFileUrl ? 'PENDING_REVIEW' : 'UNPAID',
        },
      });

      for (const stageDef of SHIPPING_STAGES) {
        await prisma.shipmentStage.create({
          data: {
            shipmentId: newShipment.id,
            stageIndex: stageDef.index,
            titleAr: stageDef.titleAr,
            titleEn: stageDef.titleEn,
            titleZh: stageDef.titleZh,
            description: stageDef.descriptionAr,
            location: stageDef.defaultLocationAr,
            isCompleted: stageDef.index === 1,
            isCurrent: stageDef.index === 1,
            completedAt: stageDef.index === 1 ? new Date() : null,
          },
        });
      }

      linkedShipmentId = newShipment.id;
    }

    const ordCount = await prisma.productOrder.count();
    const orderNumber = `VS-ORD-${new Date().getFullYear()}-${1001 + ordCount}`;

    const order = await prisma.productOrder.create({
      data: {
        orderNumber,
        userId: session?.id || null,
        clientName,
        clientPhone,
        clientWhatsapp: clientWhatsapp || clientPhone,
        clientEmail: clientEmail || session?.email || null,
        countryCode: cleanCountry,
        city,
        deliveryAddress,
        fulfillmentMode,
        subtotalUSD,
        seaFreightUSD,
        customsClearanceUSD,
        domesticDeliveryUSD,
        totalAmountUSD,
        currencyCode: regional.currency,
        exchangeRateUsed: regional.rate,
        totalLocalAmount: regional.amountLocal,
        paymentMethod,
        paymentStatus: receiptFileUrl ? 'PENDING_REVIEW' : 'UNPAID',
        receiptFileUrl: receiptFileUrl || null,
        domesticCourierId: domesticCourierId || null,
        linkedShipmentId,
        notes: notes || null,
        items: {
          create: preparedItems,
        },
      },
      include: {
        items: true,
      },
    });

    // Decrement local stock if fulfilled from local warehouse
    if (fulfillmentMode === 'LOCAL_STOCK') {
      for (const item of preparedItems) {
        const stockField =
          cleanCountry === 'SA' ? 'stockSaudi' : cleanCountry === 'AE' ? 'stockUAE' : 'stockEgypt';
        const prod = await prisma.product.findUnique({ where: { id: item.productId } });
        if (prod) {
          const currentStock = (prod as any)[stockField] || 0;
          await prisma.product.update({
            where: { id: prod.id },
            data: { [stockField]: Math.max(0, currentStock - item.quantity) },
          });
        }
      }
    }

    let paymobUrl: string | null = null;
    if (paymentMethod === 'PAYMOB') {
      const txCount = await prisma.paymentTransaction.count();
      const transactionRef = `VS-PAY-${new Date().getFullYear()}-${1001 + txCount}`;
      const originUrl = new URL(request.url).origin;

      const paymobRes = await createPaymobCheckoutSession({
        transactionRef,
        amountLocal: regional.amountLocal,
        currency: regional.currency,
        customerName: clientName,
        customerEmail: clientEmail || session?.email || 'client@vision-shipping.com',
        customerPhone: clientPhone,
        appBaseUrl: process.env.NEXT_PUBLIC_APP_URL || originUrl,
      });

      if (paymobRes.success) {
        paymobUrl = paymobRes.paymentUrl;
        await prisma.paymentTransaction.create({
          data: {
            transactionRef,
            userId: session?.id || null,
            productOrderId: order.id,
            shipmentId: linkedShipmentId,
            gateway: 'PAYMOB',
            amountUSD: totalAmountUSD,
            currency: regional.currency,
            exchangeRate: regional.rate,
            amountLocal: regional.amountLocal,
            status: 'PENDING',
            paymobOrderId: paymobRes.paymobOrderId || null,
            paymobIntentionId: paymobRes.paymobIntentionId || null,
            paymobPaymentUrl: paymobRes.paymentUrl,
          },
        });
      }
    } else if (receiptFileUrl) {
      const txCount = await prisma.paymentTransaction.count();
      await prisma.paymentTransaction.create({
        data: {
          transactionRef: `VS-PAY-${new Date().getFullYear()}-${1001 + txCount}`,
          userId: session?.id || null,
          productOrderId: order.id,
          shipmentId: linkedShipmentId,
          gateway: paymentMethod,
          amountUSD: totalAmountUSD,
          currency: regional.currency,
          exchangeRate: regional.rate,
          amountLocal: regional.amountLocal,
          status: 'UNDER_REVIEW',
          receiptUrl: receiptFileUrl,
        },
      });
    }

    if (session?.id) {
      await prisma.notification.create({
        data: {
          userId: session.id,
          title: `تم تسجيل طلب التوريد رقم ${orderNumber} بنجاح 🛍️`,
          message: generatedTrackingNumber
            ? `تم ربط طلبك برقم تتبع شحن بحري (${generatedTrackingNumber}) لمتابعته من الصين حتى بابك.`
            : `جاري تجهيز طلبك من المخزون المحلي للتوصيل السريع إلى ${city}.`,
          link: '/portal',
          type: 'ORDER',
        },
      });
    }

    await recordAuditLog({
      actorId: session?.id || null,
      actorName: clientName,
      actorRole: session?.role || 'CLIENT',
      action: 'MARKET_ORDER_CREATED',
      entityType: 'ORDER',
      entityId: order.id,
      summaryAr: `إنشاء طلب متجر وتوريد (${orderNumber}) لدولة ${cleanCountry} بقيمة $${totalAmountUSD} (${regional.amountLocal} ${regional.currency})`,
    });

    if (clientPhone) {
      sendAutomatedWhatsApp(
        clientPhone,
        `🛍️ *VISION MARKET & FREIGHT*\nمرحباً ${clientName}، تم استلام طلب التوريد رقم *${orderNumber}* بنجاح!\nالإجمالي الواصل لبابك: *${regional.amountLocal.toLocaleString()} ${regional.currency}*${generatedTrackingNumber ? `\n🚢 رقم تتبع الشحنة المرتبطة: *${generatedTrackingNumber}*` : ''}`
      ).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      order,
      trackingNumber: generatedTrackingNumber,
      paymentUrl: paymobUrl,
    });
  } catch (error: any) {
    console.error('Error creating order:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS', 'FINANCE']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const { id, status, domesticCourierId, domesticAwb, paymentStatus } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Order ID required' }, { status: 400 });
    }

    const updated = await prisma.productOrder.update({
      where: { id },
      data: {
        status: status || undefined,
        domesticCourierId: domesticCourierId !== undefined ? domesticCourierId : undefined,
        domesticAwb: domesticAwb !== undefined ? domesticAwb : undefined,
        paymentStatus: paymentStatus || undefined,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'MARKET_ORDER_UPDATED',
      entityType: 'ORDER',
      entityId: updated.id,
      summaryAr: `تحديث حالة طلب المتجر (${updated.orderNumber}) إلى ${updated.status}`,
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (error: any) {
    console.error('Error updating order:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
