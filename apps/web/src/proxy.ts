import { NextResponse, type NextRequest } from 'next/server';
import { apiOrigin } from './lib/api-origin';

export const config = { matcher: '/api/:path*' };

/**
 * Browser and API share one origin, so the session cookie can stay `SameSite=Strict`.
 * Not in `next.config.ts`, because rewrites there are fixed at build time.
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const headers = new Headers(request.headers);
  // The browser can write anything here, and the API would believe it in the login limits.
  headers.delete('x-forwarded-for');
  return NextResponse.rewrite(new URL(pathname + search, apiOrigin()), { request: { headers } });
}
