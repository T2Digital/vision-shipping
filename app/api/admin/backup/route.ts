import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/api-guard';
import { generateDatabaseBackupPayload, backupDatabaseToR2IfConfigured } from '@/lib/backup';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = requireStaff(request, ['ADMIN']);
    if (errorResponse || !session) return errorResponse!;

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'auto'; // 'download' | 'auto'

    const payload = await generateDatabaseBackupPayload();
    const r2Result = await backupDatabaseToR2IfConfigured(payload);

    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: 'DATABASE_BACKUP_CREATED',
      entityType: 'SETTING',
      summaryAr: r2Result.uploadedToR2
        ? `تم إنشاء نسخة احتياطية ورفعها إلى Cloudflare R2 (${r2Result.fileName})`
        : `تم تصدير نسخة احتياطية محلية (${r2Result.fileName})`,
      details: payload.meta.counts,
    });

    if (mode === 'download') {
      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${r2Result.fileName}"`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      uploadedToR2: r2Result.uploadedToR2,
      fileName: r2Result.fileName,
      fileUrl: r2Result.fileUrl || null,
      counts: payload.meta.counts,
      exportedAt: payload.meta.exportedAt,
    });
  } catch (error: any) {
    console.error('Backup error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
