import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SHIPPING_STAGES } from '@/lib/stages';
import { requireStaff } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';
import { sendAutomatedWhatsApp } from '@/lib/whatsapp-baileys';
import { evaluateStageGovernance } from '@/lib/governance';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const { id } = params;
    const body = await request.json();
    const targetStageIndex = parseInt(body.stageIndex);

    if (isNaN(targetStageIndex) || targetStageIndex < 1 || targetStageIndex > 11) {
      return NextResponse.json({ success: false, error: 'Invalid stage index (must be 1 to 11)' }, { status: 400 });
    }

    const existingShipment = await prisma.shipment.findUnique({
      where: { id },
      include: {
        stages: { orderBy: { stageIndex: 'asc' } },
        documents: true,
      },
    });

    if (!existingShipment) {
      return NextResponse.json({ success: false, error: 'الشحنة غير موجودة' }, { status: 404 });
    }

    // Evaluate Strict Enterprise Governance State-Machine
    const governance = evaluateStageGovernance(
      existingShipment,
      targetStageIndex,
      {
        containerNumber: body.containerNumber,
        vesselName: body.vesselName,
        billOfLading: body.billOfLading,
        acidNumber: body.acidNumber,
        scanVerified: Boolean(body.scanVerified),
        adminOverride: Boolean(body.adminOverride),
        financialOverride: Boolean(body.financialOverride),
        overrideReason: body.overrideReason,
      },
      session.role
    );

    if (!governance.allowed) {
      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'GOVERNANCE_GATE_BLOCKED',
        entityType: 'SHIPMENT',
        entityId: id,
        summaryAr: `إيقاف انتقال غير مستوفٍ للحوكمة للشحنة (${existingShipment.trackingNumber}) إلى المرحلة ${targetStageIndex}`,
        details: { blockers: governance.blockersAr, targetStageIndex },
      });

      return NextResponse.json(
        {
          success: false,
          code: 'GOVERNANCE_BLOCKED',
          error: governance.blockersAr[0] || 'شروط الحوكمة غير مستوفاة لهذه المرحلة',
          governance,
        },
        { status: 422 }
      );
    }

    const stageDef = SHIPPING_STAGES.find((s) => s.index === targetStageIndex);
    const stageTitle = stageDef ? stageDef.titleAr : `مرحلة ${targetStageIndex}`;

    for (const stage of existingShipment.stages) {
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
        const notePrefix = body.scanVerified ? '📷 [موثق بمسح الكود] ' : '';
        if (body.notes || body.scanVerified) {
          updateData.notes = `${notePrefix}${body.notes || 'تم الفحص والتوثيق عبر نظام المسح الذكي'}`.trim();
        }
        if (body.location) updateData.location = body.location;
      }

      await prisma.shipmentStage.update({
        where: { id: stage.id },
        data: updateData,
      });
    }

    // Optional instant inspection photo attachment from Scanner HUD
    if (body.inspectionPhotoUrl) {
      await prisma.shipmentDocument.create({
        data: {
          shipmentId: id,
          title: body.inspectionPhotoTitle || `صورة فحص ومسح المرحلة ${targetStageIndex}`,
          docType: 'INSPECTION_PHOTO',
          fileUrl: body.inspectionPhotoUrl,
          fileSize: 'Live Camera Scan',
        },
      });
    }

    const updatedShipment = await prisma.shipment.update({
      where: { id },
      data: {
        currentStageIndex: targetStageIndex,
        currentStatusText: stageTitle,
        containerNumber: body.containerNumber || undefined,
        vesselName: body.vesselName || undefined,
        voyageNumber: body.voyageNumber || undefined,
        billOfLading: body.billOfLading || undefined,
        acidNumber: body.acidNumber || undefined,
        masterContainerId: body.masterContainerId !== undefined ? body.masterContainerId : undefined,
        estimatedArrival: body.estimatedArrival ? new Date(body.estimatedArrival) : undefined,
      },
      include: {
        stages: { orderBy: { stageIndex: 'asc' } },
        documents: true,
        domesticCourier: true,
      },
    });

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

    const usedOverride = Boolean(body.adminOverride || body.financialOverride);
    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: usedOverride
        ? 'GOVERNANCE_ADMIN_OVERRIDE'
        : body.scanVerified
        ? 'SCAN_STAGE_ADVANCE'
        : 'SHIPMENT_STAGE_UPDATED',
      entityType: 'SHIPMENT',
      entityId: id,
      summaryAr: `${usedOverride ? '⚠️ [تفويض مدير عام] ' : body.scanVerified ? '📷 [مسح باركود] ' : ''}تحديث الشحنة (${updatedShipment.trackingNumber}) إلى المرحلة ${targetStageIndex}: ${stageTitle}`,
      details: {
        stageIndex: targetStageIndex,
        location: body.location,
        notes: body.notes,
        scanVerified: Boolean(body.scanVerified),
        overrideReason: body.overrideReason || null,
      },
    });

    if (updatedShipment.clientPhone) {
      sendAutomatedWhatsApp(
        updatedShipment.clientPhone,
        `⚓ *تحديث شحنة VISION SHIPPING*\nرقم الشحنة: *${updatedShipment.trackingNumber}*\nالمرحلة الحالية (${targetStageIndex}/11): *${stageTitle}*\n${body.location ? '📍 الموقع: ' + body.location + '\n' : ''}${body.notes ? '📝 ملاحظة: ' + body.notes : ''}`
      ).catch(() => {});
    }

    return NextResponse.json({ success: true, shipment: updatedShipment, governance });
  } catch (error: any) {
    console.error('Error updating shipment stage:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
