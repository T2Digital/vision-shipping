import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SHIPPING_STAGES } from '@/lib/stages';
import { requireAuth, requireStaff } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';
import { sendAutomatedWhatsApp } from '@/lib/whatsapp-baileys';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const key = decodeURIComponent(params.id || '').trim();
    const quote = await prisma.quoteRequest.findFirst({
      where: {
        OR: [{ id: key }, { requestNumber: key }],
      },
      include: {
        user: { select: { name: true, email: true, shippingMark: true } },
        shipment: { select: { trackingNumber: true } },
      },
    });

    if (!quote) {
      return NextResponse.json({ success: false, error: 'عرض السعر غير موجود' }, { status: 404 });
    }

    if (session.role === 'CLIENT' && quote.userId && quote.userId !== session.id) {
      return NextResponse.json({ success: false, error: 'غير مصرح لك بعرض هذا السعر' }, { status: 403 });
    }

    return NextResponse.json({ success: true, quote });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();

    const existingQuote = await prisma.quoteRequest.findUnique({
      where: { id },
      include: { shipment: true },
    });

    if (!existingQuote) {
      return NextResponse.json({ success: false, error: 'Quote request not found' }, { status: 404 });
    }

    // Action 1: Admin / Pricing Officer sends or updates quote price
    if (body.action === 'PRICE_QUOTE') {
      const { session, errorResponse } = requireStaff(request, ['ADMIN', 'PRICING']);
      if (errorResponse || !session) return errorResponse!;

      const seaFreight = parseFloat(body.seaFreightCost) || 0;
      const originCharges = parseFloat(body.originCharges) || 0;
      const destCharges = parseFloat(body.destCharges) || 0;
      const domesticDelivery = parseFloat(body.domesticDeliveryCost) || 0;
      const extraServices = parseFloat(body.extraServicesCost) || 0;
      const total = seaFreight + originCharges + destCharges + domesticDelivery + extraServices;

      const updated = await prisma.quoteRequest.update({
        where: { id },
        data: {
          status: 'QUOTED',
          quotedPriceUSD: total,
          seaFreightCost: seaFreight,
          originCharges,
          destCharges,
          domesticDeliveryCost: domesticDelivery,
          extraServicesCost: extraServices,
          estimatedTransitDays: body.estimatedTransitDays || '22 - 28 يوم',
          quoteNotes: body.quoteNotes || '',
          quotedAt: new Date(),
        },
      });

      if (existingQuote.userId) {
        await prisma.notification.create({
          data: {
            userId: existingQuote.userId,
            title: `تم إصدار عرض سعر رسمي لطلبك ${existingQuote.requestNumber}`,
            message: `أصدرت إدارة فيجن عرض سعر بقيمة $${total.toLocaleString()} USD. يمكنك مراجعته وقبوله لبدء الشحن فوراً.`,
            link: '/portal',
            type: 'QUOTE',
          },
        });
      }

      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'QUOTE_PRICED',
        entityType: 'QUOTE',
        entityId: id,
        summaryAr: `تسعير طلب الشحن (${existingQuote.requestNumber}) بقيمة إجمالية $${total} USD`,
        details: { seaFreight, originCharges, destCharges, domesticDelivery, extraServices, total },
      });

      if (existingQuote.clientPhone) {
        sendAutomatedWhatsApp(
          existingQuote.clientPhone,
          `🚢 *VISION SHIPPING*\nمرحباً ${existingQuote.clientName}،\nتم إصدار عرض السعر الرسمي لطلبك رقم *${existingQuote.requestNumber}* بقيمة إجمالية *$${total.toLocaleString()} USD*.\nيرجى الدخول لبوابة العميل لمراجعة التفاصيل واعتماد بدء الشحن.`
        ).catch(() => {});
      }

      return NextResponse.json({ success: true, quote: updated });
    }

    // Action 2 & 3 require authenticated owner or staff
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    if (session.role === 'CLIENT' && existingQuote.userId && existingQuote.userId !== session.id) {
      return NextResponse.json({ success: false, error: 'غير مصرح لك بإدارة هذا الطلب' }, { status: 403 });
    }

    // Action 2: Client accepts quote (or Admin converts to shipment)
    if (body.action === 'ACCEPT_QUOTE') {
      if (existingQuote.shipment) {
        return NextResponse.json({
          success: true,
          message: 'Shipment already exists',
          shipment: existingQuote.shipment,
        });
      }

      const shipmentCount = await prisma.shipment.count();
      const trackingNumber = `VS-${new Date().getFullYear()}-${1001 + shipmentCount}`;

      await prisma.quoteRequest.update({
        where: { id },
        data: { status: 'ACCEPTED' },
      });

      const shipment = await prisma.shipment.create({
        data: {
          trackingNumber,
          quoteRequestId: id,
          userId: existingQuote.userId,
          clientName: existingQuote.clientName,
          clientPhone: existingQuote.clientPhone,
          destinationCountry: existingQuote.destinationCountry || 'EG',
          shippingType: existingQuote.shippingType,
          containerType: existingQuote.containerType,
          supplierCity: existingQuote.supplierCity,
          destinationPort: existingQuote.destinationPort,
          deliveryCity: existingQuote.domesticCity || null,
          domesticCourierId: existingQuote.domesticCourierId || null,
          deliveryCostUSD: existingQuote.domesticDeliveryCost || 0,
          acidNumber: existingQuote.acidNumber || null,
          cargoDescription: existingQuote.cargoType,
          grossWeightKg: existingQuote.grossWeight,
          volumeCBM: existingQuote.volumeCBM,
          packagesCount: existingQuote.packageCount,
          currentStageIndex: 2,
          currentStatusText: 'تم تأكيد عرض السعر وتجهيز الحجز',
          totalAmountUSD: existingQuote.quotedPriceUSD || 0,
          paidAmountUSD: 0,
          paymentStatus: 'UNPAID',
        },
      });

      for (const stageDef of SHIPPING_STAGES) {
        const isCompleted = stageDef.index <= 2;
        const isCurrent = stageDef.index === 2;
        await prisma.shipmentStage.create({
          data: {
            shipmentId: shipment.id,
            stageIndex: stageDef.index,
            titleAr: stageDef.titleAr,
            titleEn: stageDef.titleEn,
            titleZh: stageDef.titleZh,
            description: stageDef.descriptionAr,
            location: stageDef.defaultLocationAr,
            isCompleted,
            isCurrent,
            completedAt: isCompleted ? new Date() : null,
          },
        });
      }

      if (existingQuote.userId) {
        await prisma.notification.create({
          data: {
            userId: existingQuote.userId,
            title: `تم تأكيد الشحنة رسمياً برقم ${trackingNumber}`,
            message: `تم تحويل طلبك بنجاح إلى شحنة مؤكدة برقم ${trackingNumber}. يمكنك تتبع خط سيرها عبر الـ 11 مرحلة.`,
            link: `/track?number=${trackingNumber}`,
            type: 'SHIPMENT',
          },
        });
      }

      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'QUOTE_ACCEPTED_TO_SHIPMENT',
        entityType: 'SHIPMENT',
        entityId: shipment.id,
        summaryAr: `اعتماد عرض السعر (${existingQuote.requestNumber}) وإنشاء الشحنة رقم ${trackingNumber}`,
      });

      if (existingQuote.clientPhone) {
        sendAutomatedWhatsApp(
          existingQuote.clientPhone,
          `✅ *VISION SHIPPING*\nتم تأكيد شحنتك البحرية رسمياً برقم التتبع: *${trackingNumber}*\nالمسار: ${existingQuote.supplierCity} ➔ ${existingQuote.destinationPort}\nيمكنك متابعة الـ 11 مرحلة لحظة بلحظة من حسابك.`
        ).catch(() => {});
      }

      return NextResponse.json({ success: true, shipment, trackingNumber });
    }

    // Action 3: Client rejects quote
    if (body.action === 'REJECT_QUOTE') {
      const updated = await prisma.quoteRequest.update({
        where: { id },
        data: { status: 'REJECTED' },
      });

      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'QUOTE_REJECTED',
        entityType: 'QUOTE',
        entityId: id,
        summaryAr: `رفض عرض السعر للطلب (${existingQuote.requestNumber})`,
      });

      return NextResponse.json({ success: true, quote: updated });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in quote action:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
