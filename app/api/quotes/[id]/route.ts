import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SHIPPING_STAGES } from '@/lib/stages';

export const dynamic = 'force-dynamic';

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

    // Action 1: Admin sends / updates quote price
    if (body.action === 'PRICE_QUOTE') {
      const seaFreight = parseFloat(body.seaFreightCost) || 0;
      const originCharges = parseFloat(body.originCharges) || 0;
      const destCharges = parseFloat(body.destCharges) || 0;
      const extraServices = parseFloat(body.extraServicesCost) || 0;
      const total = seaFreight + originCharges + destCharges + extraServices;

      const updated = await prisma.quoteRequest.update({
        where: { id },
        data: {
          status: 'QUOTED',
          quotedPriceUSD: total,
          seaFreightCost: seaFreight,
          originCharges,
          destCharges,
          extraServicesCost: extraServices,
          estimatedTransitDays: body.estimatedTransitDays || '25 - 32 يوم',
          quoteNotes: body.quoteNotes || '',
          quotedAt: new Date(),
        },
      });

      // Send In-app Notification to customer
      if (existingQuote.userId) {
        await prisma.notification.create({
          data: {
            userId: existingQuote.userId,
            title: `تم إصدار عرض سعر لطلبك ${existingQuote.requestNumber}`,
            message: `أصدرت إدارة فيجن للشحن عرض سعر رسمي بقيمة $${total.toLocaleString()} USD. يرجى مراجعته وقبوله.`,
            link: '/portal',
            type: 'QUOTE',
          },
        });
      }

      return NextResponse.json({ success: true, quote: updated });
    }

    // Action 2: Client accepts quote (or Admin converts to shipment)
    if (body.action === 'ACCEPT_QUOTE') {
      if (existingQuote.shipment) {
        return NextResponse.json({ success: true, message: 'Shipment already exists', shipment: existingQuote.shipment });
      }

      const shipmentCount = await prisma.shipment.count();
      const trackingNumber = `VS-${new Date().getFullYear()}-${1001 + shipmentCount}`;

      // Update quote status
      await prisma.quoteRequest.update({
        where: { id },
        data: { status: 'ACCEPTED' },
      });

      // Create new Shipment
      const shipment = await prisma.shipment.create({
        data: {
          trackingNumber,
          quoteRequestId: id,
          userId: existingQuote.userId,
          clientName: existingQuote.clientName,
          clientPhone: existingQuote.clientPhone,
          shippingType: existingQuote.shippingType,
          containerType: existingQuote.containerType,
          supplierCity: existingQuote.supplierCity,
          destinationPort: existingQuote.destinationPort,
          cargoDescription: existingQuote.cargoType,
          grossWeightKg: existingQuote.grossWeight,
          volumeCBM: existingQuote.volumeCBM,
          packagesCount: existingQuote.packageCount,
          currentStageIndex: 2, // 2 = Quotation Confirmed & Booking initiated
          currentStatusText: 'تم تأكيد عرض السعر وتجهيز الحجز',
          totalAmountUSD: existingQuote.quotedPriceUSD || 0,
          paidAmountUSD: 0,
          paymentStatus: 'UNPAID',
        },
      });

      // Create all 11 stages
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

      // Notify customer
      if (existingQuote.userId) {
        await prisma.notification.create({
          data: {
            userId: existingQuote.userId,
            title: `تم إنشاء الشحنة رسمياً برقم ${trackingNumber}`,
            message: `تم تحويل طلبك بنجاح إلى شحنة مؤكدة برقم ${trackingNumber}. يمكنك تتبع خط سيرها الآن خطوة بخطوة.`,
            link: `/track?number=${trackingNumber}`,
            type: 'SHIPMENT',
          },
        });
      }

      return NextResponse.json({ success: true, shipment, trackingNumber });
    }

    // Action 3: Client rejects quote
    if (body.action === 'REJECT_QUOTE') {
      const updated = await prisma.quoteRequest.update({
        where: { id },
        data: { status: 'REJECTED' },
      });
      return NextResponse.json({ success: true, quote: updated });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in quote action:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
