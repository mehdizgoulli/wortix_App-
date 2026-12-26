import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password-hash.js';

const PASSWORD = 'grüner Apfelbaum 7';

describe('password hash', () => {
  it('accepts the right password and refuses a wrong one', async () => {
    const hash = await hashPassword(PASSWORD);

    expect(await verifyPassword(PASSWORD, hash)).toBe(true);
    expect(await verifyPassword(`${PASSWORD}!`, hash)).toBe(false);
  });

  it('accepts an umlaut that was typed as two code points', async () => {
    const hash = await hashPassword(PASSWORD.normalize('NFC'));

    expect(await verifyPassword(PASSWORD.normalize('NFD'), hash)).toBe(true);
  });

  it('uses Argon2id and a new salt every time', async () => {
    const [first, second] = await Promise.all([hashPassword(PASSWORD), hashPassword(PASSWORD)]);

    expect(first).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=1\$/);
    expect(first).not.toBe(second);
  });

  it('refuses a stored value that is not an Argon2id hash', async () => {
    await expect(verifyPassword(PASSWORD, 'plain text')).rejects.toThrow('unknown format');
  });
});
