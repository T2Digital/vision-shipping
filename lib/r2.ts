import { S3Client, PutObjectCommand, ObjectCannedACL } from '@aws-sdk/client-s3';

// Check if Cloudflare R2 credentials are configured
export function isR2Configured(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_R2_ACCOUNT_ID &&
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
    process.env.CLOUDFLARE_R2_BUCKET_NAME
  );
}

// Initialize S3 Client targeting Cloudflare R2 endpoint
function getR2Client(): S3Client {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID;
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || '';
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || '';

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

/**
 * Uploads a file buffer directly to Cloudflare R2 Bucket
 */
export async function uploadToR2(
  fileBuffer: Buffer,
  filename: string,
  contentType: string
): Promise<{ success: boolean; url: string; key: string }> {
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'vision-shipping';
  const publicDomain = process.env.CLOUDFLARE_R2_PUBLIC_URL || '';

  const client = getR2Client();
  const key = `uploads/${Date.now()}_${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: fileBuffer,
    ContentType: contentType,
  });

  await client.send(command);

  // Return public URL or fallback R2 Dev URL
  const url = publicDomain 
    ? `${publicDomain.replace(/\/$/, '')}/${key}`
    : `https://${bucketName}.${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${key}`;

  return {
    success: true,
    url,
    key,
  };
}
