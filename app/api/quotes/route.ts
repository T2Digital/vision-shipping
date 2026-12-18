import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, getRequestSession } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId');
    const status = searchParams.get('status');
    const country = searchParams.get('country');

    const where: any = {};
    // Zero-Trust isolation: CLIENT can only ever fetch their own quote requests
    if (session.role === 'CLIENT') {
      where.userId = session.id;
    } else if (requestedUserId) {
      where.userId = requestedUserId;
    }

    if (status) where.status = status;
    if (country) where.destinationCountry = country.toUpperCase();

    const quotes = await prisma.quoteRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, phone: true, company: true, shippingMark: true, countryCode: true } },
        shipment: { select: { id: true, trackingNumber: true, currentStageIndex: true } },
      },
    });

    return NextResponse.json({ success: true, quotes });
  } catch (error: any) {
    console.error('Error fetching quotes:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = getRequestSession(request);
    const body = await request.json();

    if (!body.clientName || !body.clientPhone || !body.supplierCity || !body.destinationPort || !body.cargoType) {
      return NextResponse.json(
        { success: false, error: 'يرجى استكمال الحقول الأساسية لطلب الشحن' },
        { status: 400 }
      );
    }

    const count = await prisma.quoteRequest.count();
    const requestNumber = `VS-REQ-${new Date().getFullYear()}-${1001 + count}`;
    const resolvedUserId = session?.role === 'CLIENT' ? session.id : body.userId || session?.id || null;
    const cleanCountry = ['EG', 'SA', 'AE'].includes((body.destinationCountry || '').toUpperCase())
      ? body.destinationCountry.toUpperCase()
      : 'EG';

    const quote = await prisma.quoteRequest.create({
      data: {
        requestNumber,
        userId: resolvedUserId,
        clientName: body.clientName,
        clientPhone: body.clientPhone,
        clientEmail: body.clientEmail || session?.email || null,
        originCountry: body.originCountry || 'الصين',
        destinationCountry: cleanCountry,
        supplierCity: body.supplierCity,
        supplierName: body.supplierName || null,
        supplierContact: body.supplierContact || null,
        supplierAddress: body.supplierAddress || null,
        destinationPort: body.destinationPort,
        domesticCity: body.domesticCity || null,
        domesticCourierId: body.domesticCourierId || null,
        shippingType: body.shippingType,
        containerType: body.containerType || null,
        containerCount: parseInt(body.containerCount) || 1,
        packageCount: body.packageCount ? parseInt(body.packageCount) : null,
        grossWeight: body.grossWeight ? parseFloat(body.grossWeight) : null,
        volumeCBM: body.volumeCBM ? parseFloat(body.volumeCBM) : null,
        cargoType: body.cargoType,
        needInspection: Boolean(body.needInspection),
        needInsurance: Boolean(body.needInsurance),
        acidNumber: body.acidNumber || null,
        documentsJson: body.documentsJson
          ? typeof body.documentsJson === 'string'
            ? body.documentsJson
            : JSON.stringify(body.documentsJson)
          : null,
        status: 'PENDING',
      },
    });

    await recordAuditLog({
      actorId: resolvedUserId,
      actorName: body.clientName,
      actorRole: session?.role || 'CLIENT',
      action: 'QUOTE_CREATED',
      entityType: 'QUOTE',
      entityId: quote.id,
      summaryAr: `تقديم طلب عرض سعر جديد (${requestNumber}) من ${body.supplierCity} إلى ${body.destinationPort}`,
    });

    return NextResponse.json({ success: true, quote });
  } catch (error: any) {
    console.error('Error creating quote:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
