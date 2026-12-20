import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { trackWithCourier, getCourierIntegrationMatrix } from '@/lib/couriers/adapters';
import type { CourierAdapterType } from '@/lib/couriers/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const awb = searchParams.get('awb');
    const courierCode = searchParams.get('courierCode');

    if (!awb) {
      return NextResponse.json({
        success: true,
        integrations: getCourierIntegrationMatrix(),
      });
    }

    const courier = courierCode
      ? await prisma.domesticCourier.findFirst({ where: { code: courierCode } })
      : null;

    const result = await trackWithCourier(
      {
        code: courier?.code || courierCode || 'MANUAL',
        adapterType: (courier?.apiAdapterType || 'MANUAL') as CourierAdapterType,
        apiEndpoint: courier?.apiEndpoint,
        apiKey: courier?.apiKey,
        trackingUrlTemplate: courier?.trackingUrlTemplate,
      },
      awb
    );

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
