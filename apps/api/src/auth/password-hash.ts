import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const argon2Async = promisify(argon2);

// Above the OWASP minimum of 19 MiB and 2 passes.
const MEMORY_KIB = 65_536;
const PASSES = 3;
const PARALLELISM = 1;
const HASH_BYTES = 32;
const SALT_BYTES = 16;

// The standard PHC format keeps the parameters, so they can be raised later.
const PHC_PATTERN = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([\w+/]+)\$([\w+/]+)$/;

const toBase64 = (bytes: Buffer): string => bytes.toString('base64').replaceAll('=', '');

// `ü` can be typed as one or two code points. Both must give the same hash.
const toMessage = (password: string): string => password.normalize('NFC');

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await argon2Async('argon2id', {
    message: toMessage(password),
    nonce: salt,
    memory: MEMORY_KIB,
    passes: PASSES,
    parallelism: PARALLELISM,
    tagLength: HASH_BYTES,
  });
  const parameters = `m=${String(MEMORY_KIB)},t=${String(PASSES)},p=${String(PARALLELISM)}`;
  return `$argon2id$v=19$${parameters}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, memory, passes, parallelism, salt, hash] = PHC_PATTERN.exec(stored) ?? [];
  if (!salt || !hash) throw new Error('Stored password hash has an unknown format');

  const expected = Buffer.from(hash, 'base64');
  const actual = await argon2Async('argon2id', {
    message: toMessage(password),
    nonce: Buffer.from(salt, 'base64'),
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
    tagLength: expected.length,
  });
  return timingSafeEqual(actual, expected);
}
