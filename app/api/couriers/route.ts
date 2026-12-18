import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getRequestSession, requireStaff } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = getRequestSession(request);
    const isStaff = session && session.role !== 'CLIENT';

    const { searchParams } = new URL(request.url);
    const country = (searchParams.get('country') || '').toUpperCase();
    const weightKg = parseFloat(searchParams.get('weightKg') || '0');
    const cbm = parseFloat(searchParams.get('cbm') || '0');

    const where: any = {};
    if (!isStaff) where.isActive = true;
    if (country && ['EG', 'SA', 'AE'].includes(country)) {
      where.countryCode = country;
    }

    const couriers = await prisma.domesticCourier.findMany({
      where,
      orderBy: [{ countryCode: 'asc' }, { baseFeeUSD: 'asc' }],
    });

    const enriched = couriers.map((c) => {
      const weightCost = weightKg > 0 ? weightKg * c.ratePerKgUSD : 0;
      const volumeCost = cbm > 0 ? cbm * c.ratePerCbmUSD : 0;
      const estimatedCostUSD =
        Math.round((c.baseFeeUSD + Math.max(weightCost, volumeCost)) * 100) / 100;

      return {
        ...c,
        apiKey: isStaff ? c.apiKey : undefined,
        estimatedCostUSD,
      };
    });

    return NextResponse.json({ success: true, couriers: enriched });
  } catch (error: any) {
    console.error('Error fetching couriers:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const count = await prisma.domesticCourier.count();
    const cleanCountry = ['EG', 'SA', 'AE'].includes((body.countryCode || '').toUpperCase())
      ? body.countryCode.toUpperCase()
      : 'EG';

    const courier = await prisma.domesticCourier.create({
      data: {
        code: body.code || `CR_${cleanCountry}_${101 + count}`,
        nameAr: body.nameAr,
        nameEn: body.nameEn || body.nameAr,
        countryCode: cleanCountry,
        serviceType: body.serviceType || 'PARCEL_AND_PALLET',
        coverageZones: body.coverageZones || 'جميع المدن والمناطق الرئيسية',
        logoUrl: body.logoUrl || null,
        baseFeeUSD: parseFloat(body.baseFeeUSD) || 6.0,
        ratePerKgUSD: parseFloat(body.ratePerKgUSD) || 0.35,
        ratePerCbmUSD: parseFloat(body.ratePerCbmUSD) || 18.0,
        estimatedDays: body.estimatedDays || '1 - 3 أيام',
        trackingUrlTemplate: body.trackingUrlTemplate || null,
        apiAdapterType: body.apiAdapterType || 'MANUAL',
        apiEndpoint: body.apiEndpoint || null,
        apiKey: body.apiKey || null,
        contactPhone: body.contactPhone || null,
        isActive: body.isActive !== false,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'COURIER_CREATED',
      entityType: 'COURIER',
      entityId: courier.id,
      summaryAr: `إضافة شركة شحن داخلي جديدة: ${courier.nameAr} (${cleanCountry})`,
    });

    return NextResponse.json({ success: true, courier });
  } catch (error: any) {
    console.error('Error creating courier:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: 'Courier ID required' }, { status: 400 });
    }

    const updated = await prisma.domesticCourier.update({
      where: { id: body.id },
      data: {
        nameAr: body.nameAr || undefined,
        nameEn: body.nameEn || undefined,
        countryCode: body.countryCode || undefined,
        coverageZones: body.coverageZones || undefined,
        baseFeeUSD: body.baseFeeUSD !== undefined ? parseFloat(body.baseFeeUSD) : undefined,
        ratePerKgUSD: body.ratePerKgUSD !== undefined ? parseFloat(body.ratePerKgUSD) : undefined,
        ratePerCbmUSD: body.ratePerCbmUSD !== undefined ? parseFloat(body.ratePerCbmUSD) : undefined,
        estimatedDays: body.estimatedDays || undefined,
        trackingUrlTemplate: body.trackingUrlTemplate !== undefined ? body.trackingUrlTemplate : undefined,
        apiAdapterType: body.apiAdapterType || undefined,
        apiEndpoint: body.apiEndpoint !== undefined ? body.apiEndpoint : undefined,
        apiKey: body.apiKey !== undefined ? body.apiKey : undefined,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'COURIER_UPDATED',
      entityType: 'COURIER',
      entityId: updated.id,
      summaryAr: `تحديث إعدادات وأسعار شركة الشحن الداخلي: ${updated.nameAr}`,
    });

    return NextResponse.json({ success: true, courier: updated });
  } catch (error: any) {
    console.error('Error updating courier:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
