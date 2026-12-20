import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/api-guard';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { orderNumber: string } }
) {
  try {
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const key = decodeURIComponent(params.orderNumber || '').trim();
    const order = await prisma.productOrder.findFirst({
      where: {
        OR: [{ orderNumber: key }, { id: key }],
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                titleAr: true,
                titleEn: true,
                imagesJson: true,
                unitNameAr: true,
                unitNameEn: true,
                supplier: { select: { code: true, nameAr: true, nameEn: true, city: true } },
              },
            },
          },
        },
        domesticCourier: {
          select: { id: true, nameAr: true, nameEn: true, estimatedDays: true },
        },
        linkedShipment: {
          select: {
            id: true,
            trackingNumber: true,
            currentStageIndex: true,
            currentStatusText: true,
            destinationPort: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ success: false, error: 'الطلب غير موجود' }, { status: 404 });
    }

    if (session.role === 'CLIENT' && order.userId && order.userId !== session.id) {
      return NextResponse.json({ success: false, error: 'غير مصرح لك بعرض هذا الطلب' }, { status: 403 });
    }

    return NextResponse.json({ success: true, order });
  } catch (error: any) {
    console.error('Error fetching order detail:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
