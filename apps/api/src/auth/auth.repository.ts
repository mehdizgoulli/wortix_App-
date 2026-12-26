import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../core/database.service.js';
import type { SessionTimes } from './domain/session-lifetime.js';

export interface LoginUser {
  id: string;
  passwordHash: string;
  totpSecretEncrypted: string | null;
}

export interface StoredSession extends SessionTimes {
  id: string;
  user: { id: string; email: string };
}

@Injectable()
export class AuthRepository {
  constructor(private readonly database: DatabaseService) {}

  findLoginUser(email: string): Promise<LoginUser | null> {
    return this.database.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, totpSecretEncrypted: true },
    });
  }

  /** Atomic, so two logins at the same moment cannot use the same code. */
  async useTotpStep(userId: string, step: number): Promise<boolean> {
    const { count } = await this.database.user.updateMany({
      where: { id: userId, OR: [{ totpLastUsedStep: null }, { totpLastUsedStep: { lt: step } }] },
      data: { totpLastUsedStep: step },
    });
    return count === 1;
  }

  async useRecoveryCode(userId: string, codeHash: string): Promise<boolean> {
    const { count } = await this.database.recoveryCode.deleteMany({ where: { userId, codeHash } });
    return count === 1;
  }

  async createSession(userId: string, tokenHash: string, now: Date): Promise<void> {
    await this.database.session.create({
      data: { userId, tokenHash, createdAt: now, lastSeenAt: now },
    });
  }

  findSession(tokenHash: string): Promise<StoredSession | null> {
    return this.database.session.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        createdAt: true,
        lastSeenAt: true,
        user: { select: { id: true, email: true } },
      },
    });
  }

  // The "many" variants do not fail when the session was deleted a moment ago.
  async touchSession(id: string, now: Date): Promise<void> {
    await this.database.session.updateMany({ where: { id }, data: { lastSeenAt: now } });
  }

  async deleteSession(id: string): Promise<void> {
    await this.database.session.deleteMany({ where: { id } });
  }

  async deleteAllSessions(userId: string): Promise<void> {
    await this.database.session.deleteMany({ where: { userId } });
  }
}
