import { NextResponse } from 'next/server';
import { getRequestSession, requireStaff } from '@/lib/api-guard';
import { getSettingsMap, upsertSettings, DEFAULT_SYSTEM_SETTINGS } from '@/lib/settings';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = getRequestSession(request);
    const isAdmin = session?.role === 'ADMIN';
    const settings = await getSettingsMap(isAdmin);

    return NextResponse.json({
      success: true,
      settings,
      schema: isAdmin ? DEFAULT_SYSTEM_SETTINGS : undefined,
    });
  } catch (error: any) {
    console.error('Error loading settings:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const updates = body.settings || body;

    if (!updates || typeof updates !== 'object') {
      return NextResponse.json({ success: false, error: 'بيانات الإعدادات غير صالحة' }, { status: 400 });
    }

    const cleanUpdates: Record<string, string> = {};
    for (const [k, v] of Object.entries(updates)) {
      if (k === 'settings') continue;
      if (v !== undefined && v !== null) {
        cleanUpdates[k] = String(v);
      }
    }

    await upsertSettings(cleanUpdates);

    const paymobToggled =
      cleanUpdates.paymob_enabled !== undefined
        ? ` — بوابة Paymob: ${cleanUpdates.paymob_enabled === 'true' ? 'مفعلة وظاهرة للعملاء' : 'مخفية'}`
        : '';

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: cleanUpdates.paymob_enabled !== undefined ? 'PAYMOB_TOGGLED' : 'SETTINGS_UPDATED',
      entityType: 'SETTING',
      summaryAr: `تحديث إعدادات النظام بواسطة ${session.name}${paymobToggled}`,
      details: Object.keys(cleanUpdates).reduce((acc: any, key) => {
        acc[key] = DEFAULT_SYSTEM_SETTINGS[key]?.isSecret ? '***REDACTED***' : cleanUpdates[key];
        return acc;
      }, {}),
    });

    const updatedSettings = await getSettingsMap(true);
    return NextResponse.json({
      success: true,
      message: 'تم حفظ إعدادات المنصة بنجاح',
      settings: updatedSettings,
    });
  } catch (error: any) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
