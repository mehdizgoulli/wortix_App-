import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ProblemError } from '../common/problem-error.js';
import { FREE_ATTEMPTS } from './domain/login-throttle.js';
import { LoginThrottleRepository } from './login-throttle.repository.js';

export interface LoginSource {
  email: string;
  address: string;
}

/** Hashed, so the table does not collect addresses and mistyped emails. */
const keyFor = (kind: string, value: string): string =>
  `${kind}:${createHash('sha256').update(value).digest('hex')}`;

const keysOf = ({ email, address }: LoginSource) => ({
  address: keyFor('address', address),
  account: keyFor('account', email),
});

@Injectable()
export class LoginThrottleService {
  constructor(private readonly repository: LoginThrottleRepository) {}

  /** Works the same for unknown emails, so it does not show which account exists. */
  async assertAllowed(source: LoginSource): Promise<void> {
    const now = new Date();
    const keys = keysOf(source);
    await this.repository.deleteForgotten(now);
    const blockedUntil = await this.repository.countUnlessBlocked(
      [
        { key: keys.address, freeAttempts: FREE_ATTEMPTS.address },
        { key: keys.account, freeAttempts: FREE_ATTEMPTS.account },
      ],
      now,
    );
    if (!blockedUntil) return;

    const seconds = Math.ceil((blockedUntil.getTime() - now.getTime()) / 1000);
    throw new ProblemError(429, 'TOO_MANY_LOGINS', 'Too many logins', {
      'Retry-After': String(seconds),
    });
  }

  async forget(source: LoginSource): Promise<void> {
    await this.repository.clear(Object.values(keysOf(source)));
  }
}
