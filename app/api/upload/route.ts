import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { isR2Configured, uploadToR2 } from '@/lib/r2';
import { requireAuth } from '@/lib/api-guard';

export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.pdf',
  '.xlsx',
  '.xls',
]);

export async function POST(request: Request) {
  try {
    // Require authenticated user (prevents anonymous R2/disk abuse)
    const { session, errorResponse } = requireAuth(request);
    if (errorResponse || !session) return errorResponse!;

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'لم يتم اختيار أي ملف للرفع' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'حجم الملف يتجاوز الحد الأقصى المسموح به (10 MB)' },
        { status: 413 }
      );
    }

    const ext = path.extname(file.name || '').toLowerCase();
    const contentType = (file.type || '').toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext) && !ALLOWED_MIME_TYPES.has(contentType)) {
      return NextResponse.json(
        {
          success: false,
          error: 'نوع الملف غير مدعوم. المسموح: JPG, PNG, WEBP, GIF, PDF, Excel',
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const safeMime = contentType || 'application/octet-stream';
    const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2) + ' MB';

    // 1. Cloudflare R2 Cloud Storage (production persistent storage)
    if (isR2Configured()) {
      try {
        const r2Result = await uploadToR2(buffer, file.name, safeMime);
        return NextResponse.json({
          success: true,
          storageType: 'CLOUDFLARE_R2',
          fileUrl: r2Result.url,
          fileName: file.name,
          fileSize: fileSizeMB,
        });
      } catch (r2Error: any) {
        console.error('R2 Upload error, falling back to local:', r2Error);
      }
    }

    // 2. Local Disk Fallback (for local dev when R2 env vars are absent)
    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filename = `${timestamp}_${safeName}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');

    await mkdir(uploadDir, { recursive: true });
    const filepath = path.join(uploadDir, filename);
    await writeFile(filepath, buffer);

    return NextResponse.json({
      success: true,
      storageType: 'LOCAL_DISK',
      fileUrl: `/uploads/${filename}`,
      fileName: file.name,
      fileSize: fileSizeMB,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
