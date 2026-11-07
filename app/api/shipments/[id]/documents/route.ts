import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();

    const document = await prisma.shipmentDocument.create({
      data: {
        shipmentId: id,
        title: body.title,
        docType: body.docType || 'OTHER',
        fileUrl: body.fileUrl,
        fileSize: body.fileSize || '1.5 MB',
      },
    });

    return NextResponse.json({ success: true, document });
  } catch (error: any) {
    console.error('Error adding document:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
