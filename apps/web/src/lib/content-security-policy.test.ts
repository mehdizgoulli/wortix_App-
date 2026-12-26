import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy } from './content-security-policy';

describe('contentSecurityPolicy', () => {
  it('allows nothing unsafe outside development', () => {
    const policy = contentSecurityPolicy('abc', false);

    expect(policy).not.toContain('unsafe');
    expect(policy).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic';");
    expect(policy).toContain("frame-ancestors 'none'");
  });

  it('never allows inline scripts, not even in development', () => {
    expect(contentSecurityPolicy('abc', true)).not.toMatch(/script-src[^;]*unsafe-inline/);
  });
});
