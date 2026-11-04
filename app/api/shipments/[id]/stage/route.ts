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
    const targetStageIndex = parseInt(body.stageIndex);

    if (isNaN(targetStageIndex) || targetStageIndex < 1 || targetStageIndex > 11) {
      return NextResponse.json({ success: false, error: 'Invalid stage index (must be 1 to 11)' }, { status: 400 });
    }

    const stageDef = SHIPPING_STAGES.find((s) => s.index === targetStageIndex);
    const stageTitle = stageDef ? stageDef.titleAr : `مرحلة ${targetStageIndex}`;

    // Update all stages for this shipment
    const allStages = await prisma.shipmentStage.findMany({
      where: { shipmentId: id },
    });

    for (const stage of allStages) {
      const isCompleted = stage.stageIndex < targetStageIndex;
      const isCurrent = stage.stageIndex === targetStageIndex;
      
      const updateData: any = {
        isCompleted,
        isCurrent,
      };

      if (isCompleted && !stage.completedAt) {
        updateData.completedAt = new Date();
      }

      if (isCurrent) {
        updateData.completedAt = new Date();
        if (body.notes) updateData.notes = body.notes;
        if (body.location) updateData.location = body.location;
      }

      await prisma.shipmentStage.update({
        where: { id: stage.id },
        data: updateData,
      });
    }

    // Update the shipment master record
    const updatedShipment = await prisma.shipment.update({
      where: { id },
      data: {
        currentStageIndex: targetStageIndex,
        currentStatusText: stageTitle,
        containerNumber: body.containerNumber || undefined,
        vesselName: body.vesselName || undefined,
        billOfLading: body.billOfLading || undefined,
        estimatedArrival: body.estimatedArrival ? new Date(body.estimatedArrival) : undefined,
      },
      include: {
        stages: { orderBy: { stageIndex: 'asc' } },
        documents: true,
      },
    });

    // Notify customer about the new stage update!
    if (updatedShipment.userId) {
      await prisma.notification.create({
        data: {
          userId: updatedShipment.userId,
          title: `تحديث جديد للشحنة ${updatedShipment.trackingNumber}`,
          message: `انتقلت الشحنة إلى المرحلة ${targetStageIndex}: (${stageTitle}). ${body.notes ? 'ملاحظة: ' + body.notes : ''}`,
          link: `/track?number=${updatedShipment.trackingNumber}`,
          type: 'STAGE',
        },
      });
    }

    return NextResponse.json({ success: true, shipment: updatedShipment });
  } catch (error: any) {
    console.error('Error updating shipment stage:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
