/** Only scripts with this request's nonce run, so an injected script does nothing. */
export function contentSecurityPolicy(nonce: string, isDevelopment: boolean): string {
  // React and the live reload need more freedom in development.
  const scriptExtra = isDevelopment ? " 'unsafe-eval'" : '';
  const styleSource = isDevelopment ? "'unsafe-inline'" : `'nonce-${nonce}'`;
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${scriptExtra}`,
    `style-src 'self' ${styleSource}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
