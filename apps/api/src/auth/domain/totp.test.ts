import { describe, expect, it } from 'vitest';
import { findTotpStep, totpCode, totpStep } from './totp.js';

// Secret and times from RFC 6238, appendix B. The RFC shows 8 digits, we use the last 6.
const SECRET = Buffer.from('12345678901234567890');
const at = (seconds: number) => new Date(seconds * 1000);

describe('totpCode', () => {
  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1111111111, '050471'],
    [1234567890, '005924'],
    [2000000000, '279037'],
    [20000000000, '353130'],
  ])('matches the RFC at second %i', (seconds, code) => {
    expect(totpCode(SECRET, totpStep(at(seconds)))).toBe(code);
  });
});

describe('findTotpStep', () => {
  const now = at(1111111111);
  const step = totpStep(now);

  it.each([-1, 0, 1])('accepts the code that is %i steps away and names its step', (offset) => {
    expect(findTotpStep(SECRET, totpCode(SECRET, step + offset), now)).toBe(step + offset);
  });

  it.each([-2, 2])('refuses the code that is %i steps away', (offset) => {
    expect(findTotpStep(SECRET, totpCode(SECRET, step + offset), now)).toBeUndefined();
  });

  it.each(['', '05047', '0504711', '05047ä'])('refuses "%s"', (code) => {
    expect(findTotpStep(SECRET, code, now)).toBeUndefined();
  });
});
