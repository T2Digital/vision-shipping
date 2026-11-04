import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const status = searchParams.get('status');

    const where: any = {};
    if (userId) where.userId = userId;
    if (status) where.status = status;

    const quotes = await prisma.quoteRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, phone: true, company: true } },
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
    const body = await request.json();

    const count = await prisma.quoteRequest.count();
    const requestNumber = `VS-REQ-${new Date().getFullYear()}-${1001 + count}`;

    const quote = await prisma.quoteRequest.create({
      data: {
        requestNumber,
        userId: body.userId || null,
        clientName: body.clientName,
        clientPhone: body.clientPhone,
        clientEmail: body.clientEmail || null,
        originCountry: body.originCountry || 'الصين',
        supplierCity: body.supplierCity,
        destinationPort: body.destinationPort,
        shippingType: body.shippingType,
        containerType: body.containerType || null,
        containerCount: parseInt(body.containerCount) || 1,
        packageCount: body.packageCount ? parseInt(body.packageCount) : null,
        grossWeight: body.grossWeight ? parseFloat(body.grossWeight) : null,
        volumeCBM: body.volumeCBM ? parseFloat(body.volumeCBM) : null,
        cargoType: body.cargoType,
        needInspection: Boolean(body.needInspection),
        needInsurance: Boolean(body.needInsurance),
        documentsJson: body.documentsJson ? JSON.stringify(body.documentsJson) : null,
        status: 'PENDING',
      },
    });

    return NextResponse.json({ success: true, quote });
  } catch (error: any) {
    console.error('Error creating quote:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
