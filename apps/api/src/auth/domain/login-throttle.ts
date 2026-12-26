const SECOND_MS = 1000;
const FIRST_DELAY_MS = 30 * SECOND_MS;
/** The cap keeps an attacker from locking the owner out for days. */
const MAX_DELAY_MS = 15 * 60 * SECOND_MS;
const FORGET_AFTER_MS = 24 * 60 * 60 * SECOND_MS;

/** More for an address than for an account, because several people can share an address. */
export const FREE_ATTEMPTS = { account: 5, address: 20 } as const;

export interface ThrottleState {
  attempts: number;
  lastAttemptAt: Date;
  blockedUntil: Date | null;
}

export const forgetBefore = (now: Date): Date => new Date(now.getTime() - FORGET_AFTER_MS);

export const activeBlock = ({ blockedUntil }: ThrottleState, now: Date): Date | undefined =>
  blockedUntil && blockedUntil > now ? blockedUntil : undefined;

/** Counts before the password is checked, so many attempts at once cannot slip through. */
export function countAttempt(state: ThrottleState, freeAttempts: number, now: Date): ThrottleState {
  const attempts = state.lastAttemptAt <= forgetBefore(now) ? 1 : state.attempts + 1;
  if (attempts < freeAttempts) return { attempts, lastAttemptAt: now, blockedUntil: null };

  const delay = Math.min(FIRST_DELAY_MS * 2 ** (attempts - freeAttempts), MAX_DELAY_MS);
  return { attempts, lastAttemptAt: now, blockedUntil: new Date(now.getTime() + delay) };
}
