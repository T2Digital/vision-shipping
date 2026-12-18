import { NextResponse } from 'next/server';
import { getSessionFromCookies, verifyJwtToken } from '@/lib/auth';

export type StaffRole = 'ADMIN' | 'PRICING' | 'OPERATIONS' | 'FINANCE';
export const ALL_STAFF_ROLES: StaffRole[] = ['ADMIN', 'PRICING', 'OPERATIONS', 'FINANCE'];

export interface AuthSession {
  id: string;
  email: string;
  role: string;
  name: string;
}

export function getRequestSession(request?: Request): AuthSession | null {
  // 1. Check HttpOnly cookie first
  const cookieSession = getSessionFromCookies();
  if (cookieSession && cookieSession.id) {
    return cookieSession as AuthSession;
  }

  // 2. Fallback to Authorization Bearer token if provided
  if (request) {
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const decoded = verifyJwtToken(token);
      if (decoded && decoded.id) {
        return decoded as AuthSession;
      }
    }
  }

  return null;
}

export function requireAuth(request?: Request): {
  session: AuthSession | null;
  errorResponse: NextResponse | null;
} {
  const session = getRequestSession(request);
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'يجب تسجيل الدخول أولاً للوصول إلى هذه الخدمة' },
        { status: 401 }
      ),
    };
  }
  return { session, errorResponse: null };
}

export function requireStaff(
  request?: Request,
  allowedRoles: StaffRole[] = ALL_STAFF_ROLES
): {
  session: AuthSession | null;
  errorResponse: NextResponse | null;
} {
  const { session, errorResponse } = requireAuth(request);
  if (errorResponse || !session) {
    return { session: null, errorResponse };
  }

  if (!allowedRoles.includes(session.role as StaffRole)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'غير مصرح لحسابك بتنفيذ هذا الإجراء الإداري' },
        { status: 403 }
      ),
    };
  }

  return { session, errorResponse: null };
}

export function generateShippingMark(countryCode: string = 'EG', countSeed: number = 1): string {
  const cleanCountry = ['EG', 'SA', 'AE'].includes(countryCode.toUpperCase())
    ? countryCode.toUpperCase()
    : 'EG';
  return `VS-${cleanCountry}-${1000 + countSeed}`;
}
