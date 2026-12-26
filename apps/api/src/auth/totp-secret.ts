import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const SECRET_BYTES = 20;
const VERSION = 'v1';

export const createTotpSecret = (): Buffer => randomBytes(SECRET_BYTES);

/** `encryptionKey` is ENCRYPTION_KEY: 32 bytes as base64. */
export function encryptTotpSecret(secret: Buffer, encryptionKey: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, Buffer.from(encryptionKey, 'base64'), iv);
  const encrypted = Buffer.concat([cipher.update(secret), cipher.final()]);
  const parts = [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64'));
  return [VERSION, ...parts].join('.');
}

export function decryptTotpSecret(stored: string, encryptionKey: string): Buffer {
  const [version, iv, tag, encrypted] = stored.split('.');
  if (version !== VERSION || !iv || !tag || !encrypted) {
    throw new Error('Stored TOTP secret has an unknown format');
  }
  try {
    const key = Buffer.from(encryptionKey, 'base64');
    const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(iv, 'base64'), {
      authTagLength: 16,
    });
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64')), decipher.final()]);
  } catch (cause) {
    throw new Error('TOTP secret cannot be decrypted. Is ENCRYPTION_KEY the right one?', { cause });
  }
}
