import { createHash, randomBytes } from 'node:crypto';

const TOKEN_BYTES = 32;

export const createSessionToken = (): string => randomBytes(TOKEN_BYTES).toString('base64url');

/** A fast hash is enough here: the token is random, so it cannot be guessed from a list. */
export const hashSessionToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
