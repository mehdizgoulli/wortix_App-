import type { CookieOptions, Request, Response } from 'express';
import { SESSION_MAX_MS } from '../domain/session-lifetime.js';

/** Browsers accept `__Host-` only with Secure, Path=/ and no Domain. */
export const SESSION_COOKIE = '__Host-session';

const options: CookieOptions = { httpOnly: true, secure: true, sameSite: 'strict', path: '/' };

export function setSessionCookie(response: Response, token: string): void {
  response.cookie(SESSION_COOKIE, token, { ...options, maxAge: SESSION_MAX_MS });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE, options);
}

export function readSessionCookie(request: Request): string | undefined {
  const prefix = `${SESSION_COOKIE}=`;
  const cookie = request.headers.cookie?.split('; ').find((part) => part.startsWith(prefix));
  return cookie?.slice(prefix.length);
}
