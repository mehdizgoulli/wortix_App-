import { Inject, Injectable } from '@nestjs/common';
import type { Env } from '../config/env.js';
import { ENV } from '../core/core.module.js';
import { AuthRepository, type LoginUser } from './auth.repository.js';
import { findTotpStep } from './domain/totp.js';
import { hashRecoveryCode } from './recovery-codes.js';
import { decryptTotpSecret } from './totp-secret.js';

@Injectable()
export class SecondFactorService {
  constructor(
    private readonly repository: AuthRepository,
    @Inject(ENV) private readonly env: Pick<Env, 'ENCRYPTION_KEY'>,
  ) {}

  /** Uses the code up: the same code never works a second time. */
  async consume(user: LoginUser, code: string): Promise<boolean> {
    const digits = code.replaceAll(' ', '');
    if (!/^\d{6}$/.test(digits)) {
      return this.repository.useRecoveryCode(user.id, hashRecoveryCode(code));
    }

    // An account from before the second factor has none. `pnpm owner:reset` adds it.
    if (!user.totpSecretEncrypted) return false;
    const secret = decryptTotpSecret(user.totpSecretEncrypted, this.env.ENCRYPTION_KEY);
    const step = findTotpStep(secret, digits, new Date());
    return step !== undefined && this.repository.useTotpStep(user.id, step);
  }
}
