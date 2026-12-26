import type { NextFunction, Request, Response } from 'express';

/** The API sends only JSON: nothing to run, to frame or to keep in a cache. */
export function securityHeaders(_request: Request, response: Response, next: NextFunction): void {
  response.set({
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });
  next();
}
