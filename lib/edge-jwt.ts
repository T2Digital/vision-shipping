const JWT_SECRET = process.env.JWT_SECRET || 'vision-shipping-enterprise-super-secret-key-2026';

export interface EdgeJwtPayload {
  id: string;
  email: string;
  role: string;
  name?: string;
  exp?: number;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson(base64Url: string): any {
  const bytes = base64UrlToUint8Array(base64Url);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text);
}

/**
 * Verifies HS256 JWT cryptographic signature and `exp` timestamp using Web Crypto API (Edge compatible).
 */
export async function verifyJwtEdge(token: string): Promise<EdgeJwtPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, signatureB64] = parts;

    const encoder = new TextEncoder();
    const keyData = encoder.encode(JWT_SECRET);
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const data = encoder.encode(`${headerB64}.${payloadB64}`);
    const signature = base64UrlToUint8Array(signatureB64);

    const isValid = await crypto.subtle.verify(
      'HMAC',
      cryptoKey,
      signature as BufferSource,
      data as BufferSource
    );
    if (!isValid) return null;

    const payload = decodeBase64UrlJson(payloadB64) as EdgeJwtPayload;
    if (!payload || !payload.id || !payload.role) return null;

    if (typeof payload.exp === 'number') {
      const nowSec = Math.floor(Date.now() / 1000);
      if (nowSec >= payload.exp) return null;
    }

    return payload;
  } catch {
    return null;
  }
}
