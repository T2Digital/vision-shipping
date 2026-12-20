import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function enrichProduct(p: any) {
  let images: string[] = [];
  let tiers: Array<{ minQty: number; priceUSD: number }> = [];
  let specs: Record<string, string> = {};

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
  try {
    specs = p.specsJson ? JSON.parse(p.specsJson) : {};
  } catch {
    specs = {};
  }

  return { ...p, images, tiers, specs };
}

export async function GET(
  _request: Request,
  { params }: { params: { sku: string } }
) {
  try {
    const key = decodeURIComponent(params.sku || '').trim();
    if (!key) {
      return NextResponse.json({ success: false, error: 'Product SKU required' }, { status: 400 });
    }

    const raw = await prisma.product.findFirst({
      where: {
        OR: [{ sku: key }, { id: key }],
        isActive: true,
      },
      include: {
        supplier: true,
      },
    });

    if (!raw) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }

    const relatedRaw = await prisma.product.findMany({
      where: {
        isActive: true,
        id: { not: raw.id },
        OR: [{ category: raw.category }, { supplierId: raw.supplierId }],
      },
      take: 4,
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
    });

    return NextResponse.json({
      success: true,
      product: enrichProduct(raw),
      related: relatedRaw.map(enrichProduct),
    });
  } catch (error: any) {
    console.error('Error fetching product detail:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
