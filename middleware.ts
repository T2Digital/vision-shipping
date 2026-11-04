import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/request';

// We decode JWT payload safely in edge middleware without requiring heavy native crypto
function parseJwtPayload(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect /admin routes
  if (pathname.startsWith('/admin')) {
    const token = request.cookies.get('vision_auth_token')?.value;

    if (!token) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      loginUrl.searchParams.set('error', 'login_required');
      return NextResponse.redirect(loginUrl);
    }

    const payload = parseJwtPayload(token);
    const validAdminRoles = ['ADMIN', 'PRICING', 'OPERATIONS', 'FINANCE'];

    if (!payload || !validAdminRoles.includes(payload.role)) {
      // If client attempts to open /admin, redirect to /portal or show access denied
      const portalUrl = new URL('/portal', request.url);
      portalUrl.searchParams.set('error', 'access_denied');
      return NextResponse.redirect(portalUrl);
    }
  }

  // Protect /portal routes
  if (pathname.startsWith('/portal')) {
    const token = request.cookies.get('vision_auth_token')?.value;
    if (!token) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/portal/:path*'],
};
