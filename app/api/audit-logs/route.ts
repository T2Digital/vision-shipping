import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff } from '@/lib/api-guard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { errorResponse } = requireStaff(request, ['ADMIN']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get('entityType');
    const limit = Math.min(200, parseInt(searchParams.get('limit') || '100'));

    const where: any = {};
    if (entityType && entityType !== 'ALL') where.entityType = entityType;

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({ success: true, logs });
  } catch (error: any) {
    console.error('Error fetching audit logs:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
