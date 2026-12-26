import { describe, expect, it } from 'vitest';
import { createRecoveryCodes, hashRecoveryCode } from './recovery-codes.js';

describe('recovery codes', () => {
  it('are ten different codes', () => {
    const codes = createRecoveryCodes();

    expect(new Set(codes).size).toBe(10);
    for (const code of codes) expect(code).toMatch(/^([A-Z2-7]{4}-){3}[A-Z2-7]{4}$/);
  });

  it('have the same hash however they are typed', () => {
    const hash = hashRecoveryCode('ABCD-EFGH-IJKL-MNOP');

    expect(hashRecoveryCode(' abcd efgh ijkl mnop ')).toBe(hash);
    expect(hashRecoveryCode('ABCD-EFGH-IJKL-MNOQ')).not.toBe(hash);
  });
});
