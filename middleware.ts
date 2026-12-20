import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJwtEdge } from '@/lib/edge-jwt';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect /admin routes with full cryptographic HS256 signature & expiration verification
  if (pathname.startsWith('/admin')) {
    const token = request.cookies.get('vision_auth_token')?.value;

    if (!token) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      loginUrl.searchParams.set('error', 'login_required');
      return NextResponse.redirect(loginUrl);
    }

    const payload = await verifyJwtEdge(token);
    const validAdminRoles = ['ADMIN', 'PRICING', 'OPERATIONS', 'FINANCE'];

    if (!payload) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      loginUrl.searchParams.set('error', 'session_expired');
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete('vision_auth_token');
      return res;
    }

    if (!validAdminRoles.includes(payload.role)) {
      const portalUrl = new URL('/portal', request.url);
      portalUrl.searchParams.set('error', 'access_denied');
      return NextResponse.redirect(portalUrl);
    }
  }

  // Protect /portal routes with full cryptographic HS256 signature & expiration verification
  if (pathname.startsWith('/portal')) {
    const token = request.cookies.get('vision_auth_token')?.value;
    if (!token) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const payload = await verifyJwtEdge(token);
    if (!payload) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      loginUrl.searchParams.set('error', 'session_expired');
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete('vision_auth_token');
      return res;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/portal/:path*'],
};
