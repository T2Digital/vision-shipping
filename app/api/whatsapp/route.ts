import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/api-guard';
import {
  getWhatsAppStatus,
  startWhatsAppPairing,
  disconnectWhatsAppSession,
  sendAutomatedWhatsApp,
} from '@/lib/whatsapp-baileys';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS', 'PRICING']);
    if (errorResponse) return errorResponse;

    return NextResponse.json({
      success: true,
      whatsapp: getWhatsAppStatus(),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN', 'OPERATIONS', 'PRICING']);
    if (errorResponse || !session) return errorResponse!;

    const body = await request.json();
    const { action, phone, message } = body;

    if (action === 'CONNECT' || action === 'GENERATE_QR') {
      if (session.role !== 'ADMIN') {
        return NextResponse.json(
          { success: false, error: 'ربط رقم واتساب الشركة متاح للمدير العام فقط' },
          { status: 403 }
        );
      }
      const state = await startWhatsAppPairing();
      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'WHATSAPP_PAIRING_STARTED',
        entityType: 'WHATSAPP',
        summaryAr: 'بدء جلسة اقتران وتوليد QR Code لمحرك واتساب الشركة (Baileys)',
      });
      return NextResponse.json({ success: true, whatsapp: state });
    }

    if (action === 'DISCONNECT') {
      if (session.role !== 'ADMIN') {
        return NextResponse.json(
          { success: false, error: 'فصل رقم واتساب الشركة متاح للمدير العام فقط' },
          { status: 403 }
        );
      }
      const state = await disconnectWhatsAppSession();
      await recordAuditLog({
        actorId: session.id,
        actorName: session.name,
        actorRole: session.role,
        action: 'WHATSAPP_DISCONNECTED',
        entityType: 'WHATSAPP',
        summaryAr: 'فصل جلسة واتساب الشركة ومسح بيانات الاقتران',
      });
      return NextResponse.json({ success: true, whatsapp: state });
    }

    if (action === 'SEND_MESSAGE') {
      if (!phone || !message) {
        return NextResponse.json(
          { success: false, error: 'رقم الهاتف ونص الرسالة مطلوبان' },
          { status: 400 }
        );
      }
      const dispatch = await sendAutomatedWhatsApp(phone, message);
      return NextResponse.json({
        success: dispatch.sent,
        sent: dispatch.sent,
        reason: dispatch.reason,
        whatsapp: getWhatsAppStatus(),
      });
    }

    return NextResponse.json({ success: false, error: 'إجراء غير معروف' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
