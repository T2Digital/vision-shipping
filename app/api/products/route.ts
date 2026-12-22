import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getRequestSession, requireStaff } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';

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

  return {
    ...p,
    images,
    tiers,
    specs,
  };
}

export async function GET(request: Request) {
  try {
    const session = getRequestSession(request);
    const isStaff = session && session.role !== 'CLIENT';

    const { searchParams } = new URL(request.url);
    const country = (searchParams.get('country') || '').toUpperCase(); // EG, SA, AE
    const category = searchParams.get('category');
    const supplierId = searchParams.get('supplierId');
    const stockOnly = searchParams.get('stockOnly') === 'true';
    const featured = searchParams.get('featured') === 'true';
    const search = searchParams.get('search');

    const where: any = {};
    if (!isStaff) where.isActive = true;
    if (category && category !== 'ALL') where.category = category;
    if (supplierId) where.supplierId = supplierId;
    if (featured) where.isFeatured = true;
    if (country && ['EG', 'SA', 'AE'].includes(country)) {
      where.availableCountries = { contains: country };
      if (stockOnly) {
        if (country === 'EG') where.stockEgypt = { gt: 0 };
        if (country === 'SA') where.stockSaudi = { gt: 0 };
        if (country === 'AE') where.stockUAE = { gt: 0 };
      }
    }

    if (search) {
      where.OR = [
        { titleAr: { contains: search } },
        { titleEn: { contains: search } },
        { sku: { contains: search } },
        { descriptionAr: { contains: search } },
      ];
    }

    const rawProducts = await prisma.product.findMany({
      where,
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
            yearsVerified: true,
            contractBadge: true,
          },
        },
      },
    });

    const products = rawProducts.map(enrichProduct);
    return NextResponse.json({ success: true, products });
  } catch (error: any) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'PRICING', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    if (!body.supplierId || !body.titleAr || body.basePriceUSD === undefined) {
      return NextResponse.json(
        { success: false, error: 'يرجى تحديد المورد وعنوان المنتج والسعر الأساسي' },
        { status: 400 }
      );
    }

    const count = await prisma.product.count();
    const sku = body.sku || `VS-PRD-${1001 + count}`;

    const imagesJson = Array.isArray(body.images)
      ? JSON.stringify(body.images)
      : body.imagesJson || JSON.stringify([]);
    const tierPricingJson = Array.isArray(body.tiers)
      ? JSON.stringify(body.tiers)
      : body.tierPricingJson || null;

    const product = await prisma.product.create({
      data: {
        sku,
        supplierId: body.supplierId,
        titleAr: body.titleAr,
        titleEn: body.titleEn || body.titleAr,
        titleZh: body.titleZh || null,
        descriptionAr: body.descriptionAr || '',
        descriptionEn: body.descriptionEn || null,
        category: body.category || 'ELECTRONICS',
        model3dType: body.model3dType || 'CUBE_TECH',
        imagesJson,
        basePriceUSD: parseFloat(body.basePriceUSD) || 0,
        comparePriceUSD: body.comparePriceUSD ? parseFloat(body.comparePriceUSD) : null,
        tierPricingJson,
        moq: parseInt(body.moq) || 1,
        unitNameAr: body.unitNameAr || 'قطعة',
        unitNameEn: body.unitNameEn || 'Unit',
        unitWeightKg: parseFloat(body.unitWeightKg) || 1.0,
        unitVolumeCBM: parseFloat(body.unitVolumeCBM) || 0.015,
        availableCountries: body.availableCountries || 'EG,SA,AE',
        stockEgypt: parseInt(body.stockEgypt) || 0,
        stockSaudi: parseInt(body.stockSaudi) || 0,
        stockUAE: parseInt(body.stockUAE) || 0,
        factoryLeadDays: parseInt(body.factoryLeadDays) || 7,
        specsJson: body.specs ? JSON.stringify(body.specs) : body.specsJson || null,
        isFeatured: Boolean(body.isFeatured),
        isActive: body.isActive !== false,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'PRODUCT_CREATED',
      entityType: 'PRODUCT',
      entityId: product.id,
      summaryAr: `إضافة منتج جديد للمتجر: ${product.titleAr} (${product.sku}) بسعر $${product.basePriceUSD}`,
    });

    return NextResponse.json({ success: true, product: enrichProduct(product) });
  } catch (error: any) {
    console.error('Error creating product:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'PRICING', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
    }

    const updateData: any = {};
    const fields = [
      'titleAr',
      'titleEn',
      'titleZh',
      'descriptionAr',
      'descriptionEn',
      'category',
      'model3dType',
      'availableCountries',
      'unitNameAr',
      'unitNameEn',
    ];
    for (const f of fields) {
      if (body[f] !== undefined) updateData[f] = body[f];
    }
    if (body.basePriceUSD !== undefined) updateData.basePriceUSD = parseFloat(body.basePriceUSD);
    if (body.moq !== undefined) updateData.moq = parseInt(body.moq);
    if (body.unitWeightKg !== undefined) updateData.unitWeightKg = parseFloat(body.unitWeightKg);
    if (body.unitVolumeCBM !== undefined) updateData.unitVolumeCBM = parseFloat(body.unitVolumeCBM);
    if (body.stockEgypt !== undefined) updateData.stockEgypt = parseInt(body.stockEgypt);
    if (body.stockSaudi !== undefined) updateData.stockSaudi = parseInt(body.stockSaudi);
    if (body.stockUAE !== undefined) updateData.stockUAE = parseInt(body.stockUAE);
    if (body.isFeatured !== undefined) updateData.isFeatured = Boolean(body.isFeatured);
    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
    if (body.images !== undefined) updateData.imagesJson = JSON.stringify(body.images);
    if (body.tiers !== undefined) updateData.tierPricingJson = JSON.stringify(body.tiers);

    const updated = await prisma.product.update({
      where: { id: body.id },
      data: updateData,
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'PRODUCT_UPDATED',
      entityType: 'PRODUCT',
      entityId: updated.id,
      summaryAr: `تحديث بيانات/مخزون المنتج: ${updated.titleAr} (${updated.sku})`,
    });

    return NextResponse.json({ success: true, product: enrichProduct(updated) });
  } catch (error: any) {
    console.error('Error updating product:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS', 'PRICING']);
    if (errorResponse || !session) return errorResponse!;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
    }

    const deleted = await prisma.product.delete({ where: { id } });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'PRODUCT_DELETED',
      entityType: 'PRODUCT',
      entityId: id,
      summaryAr: `حذف المنتج من المتجر: ${deleted.titleAr} (${deleted.sku})`,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting product:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
