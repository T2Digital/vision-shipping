import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { isR2Configured, uploadToR2 } from '@/lib/r2';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'لم يتم اختيار أي ملف للرفع' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const contentType = file.type || 'application/octet-stream';
    const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2) + ' MB';

    // 1. Check if Cloudflare R2 Cloud Storage is configured
    if (isR2Configured()) {
      try {
        const r2Result = await uploadToR2(buffer, file.name, contentType);
        return NextResponse.json({
          success: true,
          storageType: 'CLOUDFLARE_R2',
          fileUrl: r2Result.url,
          fileName: file.name,
          fileSize: fileSizeMB,
        });
      } catch (r2Error: any) {
        console.error('R2 Upload error, falling back to local:', r2Error);
        // Fall back to local disk storage if R2 fails
      }
    }

    // 2. Local Disk Fallback
    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filename = `${timestamp}_${safeName}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');

    await mkdir(uploadDir, { recursive: true });
    const filepath = path.join(uploadDir, filename);
    await writeFile(filepath, buffer);

    const fileUrl = `/uploads/${filename}`;

    return NextResponse.json({
      success: true,
      storageType: 'LOCAL_DISK',
      fileUrl,
      fileName: file.name,
      fileSize: fileSizeMB,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
