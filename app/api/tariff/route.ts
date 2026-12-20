import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff } from '@/lib/api-guard';
import { getSettingsMap } from '@/lib/settings';
import { resolveTariffsFromSettings } from '@/lib/tariff';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await getSettingsMap(true);
    const tariffs = resolveTariffsFromSettings(settings);
    return NextResponse.json({ success: true, tariffs });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'PRICING']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const allowedKeys: Array<{ key: string; group: string; desc: string }> = [
      { key: 'tariff_cbm_eg', group: 'TARIFF', desc: 'سعر CBM البحري إلى مصر (USD)' },
      { key: 'tariff_min_lcl_eg', group: 'TARIFF', desc: 'الحد الأدنى للشحن الجزئي LCL إلى مصر (USD)' },
      { key: 'tariff_customs_pct_eg', group: 'TARIFF', desc: 'نسبة الجمارك التقديرية لمصر (%)' },
      { key: 'tariff_cbm_sa', group: 'TARIFF', desc: 'سعر CBM البحري إلى السعودية (USD)' },
      { key: 'tariff_min_lcl_sa', group: 'TARIFF', desc: 'الحد الأدنى للشحن الجزئي LCL إلى السعودية (USD)' },
      { key: 'tariff_customs_pct_sa', group: 'TARIFF', desc: 'نسبة الجمارك التقديرية للسعودية (%)' },
      { key: 'tariff_cbm_ae', group: 'TARIFF', desc: 'سعر CBM البحري إلى الإمارات (USD)' },
      { key: 'tariff_min_lcl_ae', group: 'TARIFF', desc: 'الحد الأدنى للشحن الجزئي LCL إلى الإمارات (USD)' },
      { key: 'tariff_customs_pct_ae', group: 'TARIFF', desc: 'نسبة الجمارك التقديرية للإمارات (%)' },
    ];

    for (const def of allowedKeys) {
      if (body[def.key] !== undefined && body[def.key] !== '') {
        const val = String(Math.max(0, Number(body[def.key]) || 0));
        await prisma.systemSetting.upsert({
          where: { key: def.key },
          update: { value: val },
          create: { key: def.key, value: val, group: def.group, description: def.desc },
        });
      }
    }

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'TARIFF_UPDATED',
      entityType: 'SETTING',
      summaryAr: 'تحديث جدول أسعار CBM البحرية الحية للممرات الإقليمية (مصر / السعودية / الإمارات)',
    });

    const settings = await getSettingsMap(true);
    return NextResponse.json({
      success: true,
      tariffs: resolveTariffsFromSettings(settings),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
