import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff } from '@/lib/api-guard';
import { SHIPPING_STAGES } from '@/lib/stages';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS', 'PRICING']);
    if (errorResponse) return errorResponse;

    const containers = await prisma.masterContainer.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        shipments: {
          select: {
            id: true,
            trackingNumber: true,
            clientName: true,
            volumeCBM: true,
            grossWeightKg: true,
            currentStageIndex: true,
          },
        },
      },
    });

    const enriched = containers.map((c) => {
      const usedCBM = c.shipments.reduce((acc, s) => acc + (s.volumeCBM || 0), 0);
      const usedWeightKg = c.shipments.reduce((acc, s) => acc + (s.grossWeightKg || 0), 0);
      return {
        ...c,
        usedCBM: Math.round(usedCBM * 100) / 100,
        usedWeightKg: Math.round(usedWeightKg * 100) / 100,
        fillPercentage: Math.min(100, Math.round((usedCBM / (c.maxCBM || 68)) * 100)),
      };
    });

    return NextResponse.json({ success: true, containers: enriched });
  } catch (error: any) {
    console.error('Error fetching master containers:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const count = await prisma.masterContainer.count();
    const containerCode = body.containerCode || `VS-MCONT-${new Date().getFullYear()}-${101 + count}`;

    const maxCBM =
      body.containerType === '20ft' ? 28.0 : body.containerType === '40ft' ? 58.0 : 68.0;

    const container = await prisma.masterContainer.create({
      data: {
        containerCode,
        containerNumber: body.containerNumber || 'PENDING-SEAL',
        sealNumber: body.sealNumber || null,
        containerType: body.containerType || '40HC',
        maxCBM: parseFloat(body.maxCBM) || maxCBM,
        vesselName: body.vesselName || null,
        voyageNumber: body.voyageNumber || null,
        billOfLading: body.billOfLading || null,
        originPort: body.originPort || 'Ningbo / Yiwu',
        destinationCountry: (body.destinationCountry || 'EG').toUpperCase(),
        destinationPort: body.destinationPort || 'ميناء العين السخنة',
        status: body.status || 'CONSOLIDATING',
        estimatedArrival: body.estimatedArrival ? new Date(body.estimatedArrival) : null,
        notes: body.notes || null,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'MASTER_CONTAINER_CREATED',
      entityType: 'CONTAINER',
      entityId: container.id,
      summaryAr: `فتح حاوية تجميع أم جديدة (${container.containerCode}) متجهة إلى ${container.destinationPort}`,
    });

    return NextResponse.json({ success: true, container });
  } catch (error: any) {
    console.error('Error creating master container:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Batch-update Master Container AND cascade stage/vessel updates to ALL LCL shipments inside it!
export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const {
      id,
      stageIndex,
      location,
      notes,
      vesselName,
      voyageNumber,
      containerNumber,
      billOfLading,
      status,
      assignShipmentIds, // Optional array of shipment IDs to add to this container
    } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Master Container ID required' }, { status: 400 });
    }

    if (Array.isArray(assignShipmentIds) && assignShipmentIds.length > 0) {
      await prisma.shipment.updateMany({
        where: { id: { in: assignShipmentIds } },
        data: { masterContainerId: id },
      });
    }

    const updatedContainer = await prisma.masterContainer.update({
      where: { id },
      data: {
        currentStageIndex: stageIndex ? parseInt(stageIndex) : undefined,
        vesselName: vesselName !== undefined ? vesselName : undefined,
        voyageNumber: voyageNumber !== undefined ? voyageNumber : undefined,
        containerNumber: containerNumber !== undefined ? containerNumber : undefined,
        billOfLading: billOfLading !== undefined ? billOfLading : undefined,
        status: status || undefined,
        notes: notes !== undefined ? notes : undefined,
      },
      include: { shipments: true },
    });

    // If stageIndex provided, cascade stage update to ALL child LCL shipments automatically!
    let cascadedCount = 0;
    if (stageIndex) {
      const targetStage = parseInt(stageIndex);
      const stageDef = SHIPPING_STAGES.find((s) => s.index === targetStage);
      const stageTitle = stageDef ? stageDef.titleAr : `مرحلة ${targetStage}`;

      for (const sh of updatedContainer.shipments) {
        cascadedCount++;
        const allStages = await prisma.shipmentStage.findMany({ where: { shipmentId: sh.id } });
        for (const st of allStages) {
          const isCompleted = st.stageIndex < targetStage;
          const isCurrent = st.stageIndex === targetStage;
          await prisma.shipmentStage.update({
            where: { id: st.id },
            data: {
              isCompleted,
              isCurrent,
              completedAt: isCompleted || isCurrent ? st.completedAt || new Date() : st.completedAt,
              location: isCurrent && location ? location : st.location,
              notes: isCurrent && notes ? notes : st.notes,
            },
          });
        }

        await prisma.shipment.update({
          where: { id: sh.id },
          data: {
            currentStageIndex: targetStage,
            currentStatusText: stageTitle,
            containerNumber: updatedContainer.containerNumber,
            vesselName: updatedContainer.vesselName || sh.vesselName,
            voyageNumber: updatedContainer.voyageNumber || sh.voyageNumber,
            billOfLading: updatedContainer.billOfLading || sh.billOfLading,
          },
        });

        if (sh.userId) {
          await prisma.notification.create({
            data: {
              userId: sh.userId,
              title: `تحديث جماعي لحاوية شحنتك ${sh.trackingNumber} 🚢`,
              message: `وصلت الحاوية المجمعة (${updatedContainer.containerNumber}) إلى المرحلة ${targetStage}: ${stageTitle}.`,
              link: `/track?number=${sh.trackingNumber}`,
              type: 'STAGE',
            },
          });
        }
      }
    }

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'MASTER_CONTAINER_BATCH_UPDATED',
      entityType: 'CONTAINER',
      entityId: id,
      summaryAr: `تحديث الحاوية الأم (${updatedContainer.containerCode}) وتحديث ${cascadedCount} شحنة مرتبطة تلقائياً`,
    });

    return NextResponse.json({
      success: true,
      container: updatedContainer,
      cascadedShipments: cascadedCount,
    });
  } catch (error: any) {
    console.error('Error updating master container:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
