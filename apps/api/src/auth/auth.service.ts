import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { LoginRequest } from '@wortix/contracts';
import { ProblemError } from '../common/problem-error.js';
import { AuthRepository, type StoredSession } from './auth.repository.js';
import { isSessionExpired, shouldTouchSession } from './domain/session-lifetime.js';
import { LoginThrottleService } from './login-throttle.service.js';
import { hashPassword, verifyPassword } from './password-hash.js';
import { SecondFactorService } from './second-factor.service.js';
import { createSessionToken, hashSessionToken } from './session-token.js';

@Injectable()
export class AuthService {
  /** Checked when the email is unknown, so the answer takes as long as for a known one. */
  private readonly decoyHash = hashPassword(randomBytes(32).toString('hex'));

  constructor(
    private readonly repository: AuthRepository,
    private readonly secondFactor: SecondFactorService,
    private readonly throttle: LoginThrottleService,
  ) {}

  /** Returns the token for the cookie. It is not stored anywhere else. */
  async login({ email, password, code }: LoginRequest, address: string): Promise<string> {
    const source = { email, address };
    await this.throttle.assertAllowed(source);

    const user = await this.repository.findLoginUser(email);
    const isPasswordRight = await verifyPassword(
      password,
      user?.passwordHash ?? (await this.decoyHash),
    );
    // The code is used up only with the right password, so nobody else can waste it.
    const isLoginRight = user && isPasswordRight && (await this.secondFactor.consume(user, code));
    if (!isLoginRight) throw new ProblemError(401, 'LOGIN_FAILED', 'Login failed');
    await this.throttle.forget(source);

    const token = createSessionToken();
    await this.repository.createSession(user.id, hashSessionToken(token), new Date());
    return token;
  }

  async findActiveSession(token: string): Promise<StoredSession | undefined> {
    const session = await this.repository.findSession(hashSessionToken(token));
    if (!session) return undefined;

    const now = new Date();
    if (isSessionExpired(session, now)) {
      await this.repository.deleteSession(session.id);
      return undefined;
    }
    if (shouldTouchSession(session, now)) await this.repository.touchSession(session.id, now);
    return session;
  }

  logout(session: StoredSession): Promise<void> {
    return this.repository.deleteSession(session.id);
  }

  logoutEverywhere(session: StoredSession): Promise<void> {
    return this.repository.deleteAllSessions(session.user.id);
  }
}
