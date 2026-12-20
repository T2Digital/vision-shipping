import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function enrichProduct(p: any) {
  let images: string[] = [];
  let tiers: Array<{ minQty: number; priceUSD: number }> = [];
  try {
    images = p.imagesJson ? JSON.parse(p.imagesJson) : [];
  } catch {
    images = p.imagesJson ? [p.imagesJson] : [];
  }
  try {
    tiers = p.tierPricingJson ? JSON.parse(p.tierPricingJson) : [];
  } catch {
    tiers = [];
  }
  return { ...p, images, tiers };
}

export async function GET(
  _request: Request,
  { params }: { params: { code: string } }
) {
  try {
    const key = decodeURIComponent(params.code || '').trim();
    if (!key) {
      return NextResponse.json({ success: false, error: 'Supplier code required' }, { status: 400 });
    }

    const supplier = await prisma.supplier.findFirst({
      where: {
        OR: [{ code: key }, { id: key }],
        isActive: true,
      },
      include: {
        products: {
          where: { isActive: true },
          orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
          include: {
            supplier: {
              select: {
                id: true,
                code: true,
                nameAr: true,
                nameEn: true,
                city: true,
                rating: true,
                contractBadge: true,
              },
            },
          },
        },
      },
    });

    if (!supplier) {
      return NextResponse.json({ success: false, error: 'المورد غير موجود' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      supplier: {
        ...supplier,
        products: supplier.products.map(enrichProduct),
      },
    });
  } catch (error: any) {
    console.error('Error fetching supplier detail:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
