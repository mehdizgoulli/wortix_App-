import { createHmac, timingSafeEqual } from 'node:crypto';

const STEP_SECONDS = 30;
const DIGITS = 6;
/** One step before and after, for a phone clock that is a little wrong. */
const TOLERATED_STEPS = [0, -1, 1];

/** RFC 6238 with SHA-1, 30 seconds and 6 digits: what every authenticator app supports. */
export function totpCode(secret: Uint8Array, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac('sha1', secret).update(counter).digest();
  const offset = digest.readUInt8(digest.length - 1) & 0x0f;
  const number = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(number % 10 ** DIGITS).padStart(DIGITS, '0');
}

export const totpStep = (now: Date): number => Math.floor(now.getTime() / 1000 / STEP_SECONDS);

/** Returns the time step of the code. The caller stores it, so the code cannot be used again. */
export function findTotpStep(secret: Uint8Array, code: string, now: Date): number | undefined {
  const given = Buffer.from(code);
  if (given.length !== DIGITS) return undefined;
  return TOLERATED_STEPS.map((offset) => totpStep(now) + offset).find((step) =>
    timingSafeEqual(Buffer.from(totpCode(secret, step)), given),
  );
}
