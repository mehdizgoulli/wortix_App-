import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { apiOrigin } from './lib/api-origin';
import { contentSecurityPolicy } from './lib/content-security-policy';

export const config = { matcher: '/((?!_next/static|_next/image|icon.svg).*)' };

export function proxy(request: NextRequest): NextResponse {
  return request.nextUrl.pathname.startsWith('/api/') ? forwardToApi(request) : showPage(request);
}

/**
 * Browser and API share one origin, so the session cookie can stay `SameSite=Strict`.
 * Not in `next.config.ts`, because rewrites there are fixed at build time.
 */
function forwardToApi(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const headers = new Headers(request.headers);
  // The browser can write anything here, and the API would believe it in the login limits.
  headers.delete('x-forwarded-for');
  return NextResponse.rewrite(new URL(pathname + search, apiOrigin()), { request: { headers } });
}

function showPage(request: NextRequest): NextResponse {
  const nonce = randomBytes(16).toString('base64');
  const policy = contentSecurityPolicy(nonce, process.env.NODE_ENV === 'development');
  // Next.js reads the nonce from the request header and adds it to its own scripts.
  const headers = new Headers(request.headers);
  headers.set('content-security-policy', policy);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set('content-security-policy', policy);
  return response;
}
