import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createTotpSecret, decryptTotpSecret, encryptTotpSecret } from './totp-secret.js';

const newKey = () => randomBytes(32).toString('base64');

describe('TOTP secret', () => {
  it('can be read again with the same key', () => {
    const [secret, key] = [createTotpSecret(), newKey()];

    expect(decryptTotpSecret(encryptTotpSecret(secret, key), key)).toEqual(secret);
  });

  it('is different in the database every time', () => {
    const [secret, key] = [createTotpSecret(), newKey()];

    expect(encryptTotpSecret(secret, key)).not.toBe(encryptTotpSecret(secret, key));
  });

  it('cannot be read with another key', () => {
    const stored = encryptTotpSecret(createTotpSecret(), newKey());

    expect(() => decryptTotpSecret(stored, newKey())).toThrow('ENCRYPTION_KEY');
  });

  it('cannot be read after it was changed', () => {
    const key = newKey();
    const [version, iv, tag] = encryptTotpSecret(createTotpSecret(), key).split('.');
    const changed = [version, iv, tag, randomBytes(20).toString('base64')].join('.');

    expect(() => decryptTotpSecret(changed, key)).toThrow('cannot be decrypted');
  });
});
