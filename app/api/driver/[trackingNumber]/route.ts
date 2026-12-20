import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { trackingNumber: string } }
) {
  try {
    const code = decodeURIComponent(params.trackingNumber || '').trim().toUpperCase();
    const shipment = await prisma.shipment.findFirst({
      where: {
        OR: [{ trackingNumber: code }, { domesticAwb: code }],
      },
      select: {
        id: true,
        trackingNumber: true,
        clientName: true,
        clientPhone: true,
        deliveryCity: true,
        warehouseAddress: true,
        deliveryPhone: true,
        destinationPort: true,
        currentStageIndex: true,
        currentStatusText: true,
        domesticAwb: true,
        domesticStatus: true,
        packagesCount: true,
        grossWeightKg: true,
      },
    });

    if (!shipment) {
      return NextResponse.json({ success: false, error: 'الشحنة غير موجودة' }, { status: 404 });
    }

    return NextResponse.json({ success: true, shipment });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { trackingNumber: string } }
) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const code = decodeURIComponent(params.trackingNumber || '').trim().toUpperCase();
    const body = await request.json();
    const receiverName = String(body.receiverName || '').trim();
    const notes = String(body.notes || '').trim();

    if (!receiverName) {
      return NextResponse.json({ success: false, error: 'يرجى إدخال اسم المستلم' }, { status: 400 });
    }

    const shipment = await prisma.shipment.findFirst({
      where: { OR: [{ trackingNumber: code }, { domesticAwb: code }] },
      include: { stages: true },
    });

    if (!shipment) {
      return NextResponse.json({ success: false, error: 'الشحنة غير موجودة' }, { status: 404 });
    }

    // Close all stages up to Stage 11 (Delivered!)
    for (const st of shipment.stages) {
      await prisma.shipmentStage.update({
        where: { id: st.id },
        data: {
          isCompleted: st.stageIndex < 11,
          isCurrent: st.stageIndex === 11,
          completedAt: st.completedAt || new Date(),
          notes:
            st.stageIndex === 11
              ? `تم التسليم بواسطة المندوب إلى: ${receiverName}${notes ? ` — ${notes}` : ''}`
              : st.notes,
        },
      });
    }

    const updated = await prisma.shipment.update({
      where: { id: shipment.id },
      data: {
        currentStageIndex: 11,
        currentStatusText: 'تم تسليم الشحنة لباب العميل',
        domesticStatus: 'DELIVERED',
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'DRIVER_DELIVERY_CONFIRMED',
      entityType: 'SHIPMENT',
      entityId: shipment.id,
      summaryAr: `تأكيد تسليم الشحنة ${shipment.trackingNumber} للمستلم: ${receiverName}`,
    });

    return NextResponse.json({ success: true, shipment: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
