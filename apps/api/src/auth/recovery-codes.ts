import { createHash, randomBytes } from 'node:crypto';
import { inGroupsOfFour, toBase32 } from './domain/base32.ts';

const CODE_COUNT = 10;
/** 80 random bits, so a fast hash is enough: the codes cannot be guessed from a list. */
const CODE_BYTES = 10;

export const createRecoveryCodes = (): string[] =>
  Array.from({ length: CODE_COUNT }, () => inGroupsOfFour(toBase32(randomBytes(CODE_BYTES)), '-'));

/** Small letters, spaces and missing dashes do not matter. */
export const hashRecoveryCode = (code: string): string =>
  createHash('sha256')
    .update(code.toUpperCase().replace(/[^A-Z2-7]/g, ''))
    .digest('hex');
