import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const { id } = params;
    const body = await request.json();

    const existing = await prisma.shipment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'الشحنة غير موجودة' }, { status: 404 });
    }

    if (session.role === 'CLIENT' && existing.userId && existing.userId !== session.id) {
      return NextResponse.json({ success: false, error: 'غير مصرح لك بتعديل هذه الشحنة' }, { status: 403 });
    }

    // Build tracking URL automatically if courier template exists
    let resolvedTrackingUrl = body.domesticTrackingUrl;
    if (body.domesticCourierId && body.domesticAwb && !resolvedTrackingUrl) {
      const courier = await prisma.domesticCourier.findUnique({
        where: { id: body.domesticCourierId },
      });
      if (courier?.trackingUrlTemplate) {
        resolvedTrackingUrl = courier.trackingUrlTemplate.replace('{AWB}', encodeURIComponent(body.domesticAwb));
      }
    }

    const updateData: any = {};
    if (body.deliveryType !== undefined) updateData.deliveryType = body.deliveryType;
    if (body.deliveryCity !== undefined) updateData.deliveryCity = body.deliveryCity;
    if (body.warehouseAddress !== undefined) updateData.warehouseAddress = body.warehouseAddress;
    if (body.deliveryPhone !== undefined) updateData.deliveryPhone = body.deliveryPhone;
    if (body.domesticCourierId !== undefined) updateData.domesticCourierId = body.domesticCourierId || null;

    // Staff-specific domestic dispatch fields
    if (session.role !== 'CLIENT') {
      if (body.deliveryCostUSD !== undefined) updateData.deliveryCostUSD = parseFloat(body.deliveryCostUSD) || 0;
      if (body.domesticAwb !== undefined) updateData.domesticAwb = body.domesticAwb || null;
      if (resolvedTrackingUrl !== undefined) updateData.domesticTrackingUrl = resolvedTrackingUrl || null;
      if (body.domesticDriverName !== undefined) updateData.domesticDriverName = body.domesticDriverName || null;
      if (body.domesticDriverPhone !== undefined) updateData.domesticDriverPhone = body.domesticDriverPhone || null;
      if (body.domesticStatus !== undefined) updateData.domesticStatus = body.domesticStatus;
    } else if (body.deliveryCostUSD !== undefined && existing.deliveryCostUSD === 0) {
      updateData.deliveryCostUSD = parseFloat(body.deliveryCostUSD) || 0;
    }

    const updatedShipment = await prisma.shipment.update({
      where: { id },
      data: updateData,
      include: {
        domesticCourier: true,
      },
    });

    if (session.role !== 'CLIENT' && body.domesticAwb && existing.userId) {
      await prisma.notification.create({
        data: {
          userId: existing.userId,
          title: `تم تسليم شحنتك ${existing.trackingNumber} لشركة التوصيل الداخلي 🚚`,
          message: `شركة الشحن الداخلي: ${updatedShipment.domesticCourier?.nameAr || 'أسطول التوصيل'} — رقم البوليصة المحلية: ${body.domesticAwb}`,
          link: `/track?number=${existing.trackingNumber}`,
          type: 'SHIPMENT',
        },
      });
    }

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'SHIPMENT_DELIVERY_UPDATED',
      entityType: 'SHIPMENT',
      entityId: id,
      summaryAr: `تحديث بيانات التوصيل الداخلي للشحنة (${existing.trackingNumber}) — النمط: ${updatedShipment.deliveryType}`,
    });

    return NextResponse.json({ success: true, shipment: updatedShipment });
  } catch (error: any) {
    console.error('Error updating delivery details:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
