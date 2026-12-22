import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getRequestSession, requireStaff } from '@/lib/api-guard';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = getRequestSession(request);
    const isStaff = session && session.role !== 'CLIENT';

    const suppliers = await prisma.supplier.findMany({
      where: isStaff ? {} : { isActive: true },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { products: true } },
      },
    });

    return NextResponse.json({ success: true, suppliers });
  } catch (error: any) {
    console.error('Error fetching suppliers:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS', 'PRICING']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const count = await prisma.supplier.count();
    const code = body.code || `SUP-CN-${101 + count}`;

    const supplier = await prisma.supplier.create({
      data: {
        code,
        nameAr: body.nameAr,
        nameEn: body.nameEn || body.nameAr,
        nameZh: body.nameZh || null,
        city: body.city || 'Yiwu',
        province: body.province || 'Zhejiang',
        specialtyAr: body.specialtyAr || 'منتجات استيراد متنوعة',
        specialtyEn: body.specialtyEn || null,
        rating: parseFloat(body.rating) || 4.9,
        yearsVerified: parseInt(body.yearsVerified) || 5,
        isVerified: body.isVerified !== false,
        contractBadge: body.contractBadge || 'مورد متعاقد ومفحوص من VISION',
        logoUrl: body.logoUrl || null,
        coverUrl: body.coverUrl || null,
        wechatId: body.wechatId || null,
        contactPhone: body.contactPhone || null,
        descriptionAr: body.descriptionAr || null,
        descriptionEn: body.descriptionEn || null,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'SUPPLIER_CREATED',
      entityType: 'SUPPLIER',
      entityId: supplier.id,
      summaryAr: `إضافة مورد صيني معتمد جديد: ${supplier.nameAr} (${supplier.city})`,
    });

    return NextResponse.json({ success: true, supplier });
  } catch (error: any) {
    console.error('Error creating supplier:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS', 'PRICING']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: 'Supplier ID required' }, { status: 400 });
    }

    const updated = await prisma.supplier.update({
      where: { id: body.id },
      data: {
        nameAr: body.nameAr || undefined,
        nameEn: body.nameEn || undefined,
        nameZh: body.nameZh !== undefined ? body.nameZh : undefined,
        city: body.city || undefined,
        specialtyAr: body.specialtyAr || undefined,
        contractBadge: body.contractBadge || undefined,
        logoUrl: body.logoUrl !== undefined ? body.logoUrl : undefined,
        wechatId: body.wechatId !== undefined ? body.wechatId : undefined,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'SUPPLIER_UPDATED',
      entityType: 'SUPPLIER',
      entityId: updated.id,
      summaryAr: `تحديث بيانات المورد المعتمد: ${updated.nameAr}`,
    });

    return NextResponse.json({ success: true, supplier: updated });
  } catch (error: any) {
    console.error('Error updating supplier:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS']);
    if (errorResponse || !session) return errorResponse!;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Supplier ID required' }, { status: 400 });
    }

    // Archive instead of hard-deleting if supplier still owns products
    const productCount = await prisma.product.count({ where: { supplierId: id } });
    if (productCount > 0) {
      const archived = await prisma.supplier.update({
        where: { id },
        data: { isActive: false },
      });
      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'SUPPLIER_ARCHIVED',
        entityType: 'SUPPLIER',
        entityId: id,
        summaryAr: `أرشفة المورد (لوجود ${productCount} منتجات مرتبطة به): ${archived.nameAr}`,
      });
      return NextResponse.json({ success: true, archived: true, supplier: archived });
    }

    const deleted = await prisma.supplier.delete({ where: { id } });
    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'SUPPLIER_DELETED',
      entityType: 'SUPPLIER',
      entityId: id,
      summaryAr: `حذف المورد الصيني: ${deleted.nameAr}`,
    });

    return NextResponse.json({ success: true, archived: false });
  } catch (error: any) {
    console.error('Error deleting supplier:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
