import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';
import { evaluateStageGovernance } from '@/lib/governance';

export const dynamic = 'force-dynamic';

function extractNormalizedCode(rawInput: string): string {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return '';
  // If QR contains a full URL like https://.../track?number=VS-2026-1001 or JSON payload
  try {
    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      return (parsed.code || parsed.trackingNumber || parsed.mark || trimmed).toString().trim().toUpperCase();
    }
    if (trimmed.includes('number=')) {
      const u = new URL(trimmed.startsWith('http') ? trimmed : `https://vision.local/${trimmed}`);
      const num = u.searchParams.get('number');
      if (num) return num.trim().toUpperCase();
    }
  } catch {}
  return trimmed.toUpperCase();
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS', 'PRICING', 'FINANCE']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const code = extractNormalizedCode(body.code || '');
    if (!code) {
      return NextResponse.json({ success: false, error: 'لم يتم التقاط كود صالح' }, { status: 400 });
    }

    // 1. Check Shipment (by Tracking Number, Container Number, Domestic AWB, or ACID)
    const shipment = await prisma.shipment.findFirst({
      where: {
        OR: [
          { trackingNumber: code },
          { containerNumber: code },
          { domesticAwb: code },
          { acidNumber: code },
        ],
      },
      include: {
        stages: { orderBy: { stageIndex: 'asc' } },
        documents: true,
        domesticCourier: true,
        masterContainer: true,
        user: { select: { id: true, name: true, shippingMark: true, phone: true, countryCode: true } },
      },
    });

    if (shipment) {
      const nextStageIndex = Math.min(11, (shipment.currentStageIndex || 1) + 1);
      const nextGovernance = evaluateStageGovernance(
        shipment,
        nextStageIndex,
        { scanVerified: true },
        session.role
      );

      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'BARCODE_QR_SCANNED',
        entityType: 'SHIPMENT',
        entityId: shipment.id,
        summaryAr: `📷 مسح كود الشحنة (${shipment.trackingNumber}) عبر غرفة المسح الميداني`,
        details: { scannedCode: code, stage: shipment.currentStageIndex, source: body.source || 'SCANNER_HUD' },
      });

      return NextResponse.json({
        success: true,
        entityType: 'SHIPMENT',
        code,
        shipment,
        nextStageIndex,
        governance: nextGovernance,
      });
    }

    // 2. Check Master LCL Container
    const container = await prisma.masterContainer.findFirst({
      where: {
        OR: [{ containerCode: code }, { containerNumber: code }],
      },
      include: {
        shipments: {
          select: {
            id: true,
            trackingNumber: true,
            clientName: true,
            currentStageIndex: true,
            volumeCBM: true,
          },
        },
      },
    });

    if (container) {
      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'CONTAINER_QR_SCANNED',
        entityType: 'CONTAINER',
        entityId: container.id,
        summaryAr: `📷 مسح كود الحاوية الأم (${container.containerCode}) وبداخلها ${container.shipments.length} شحنات`,
        details: { scannedCode: code },
      });

      return NextResponse.json({
        success: true,
        entityType: 'MASTER_CONTAINER',
        code,
        container,
      });
    }

    // 3. Check Merchant VIP Shipping Mark (e.g. VS-EG-1001 / VS-SA-1002)
    const merchant = await prisma.user.findFirst({
      where: { shippingMark: code },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        company: true,
        countryCode: true,
        shippingMark: true,
        shipments: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { stages: { orderBy: { stageIndex: 'asc' } }, documents: true },
        },
      },
    });

    if (merchant) {
      return NextResponse.json({
        success: true,
        entityType: 'MERCHANT_MARK',
        code,
        merchant,
      });
    }

    return NextResponse.json(
      {
        success: false,
        code,
        error: `لم يتم العثور على شحنة أو حاوية أو ماركة تاجر مطابقة للكود (${code})`,
      },
      { status: 404 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
