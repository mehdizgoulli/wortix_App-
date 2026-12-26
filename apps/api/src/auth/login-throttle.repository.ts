import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../core/database.service.js';
import {
  activeBlock,
  countAttempt,
  forgetBefore,
  type ThrottleState,
} from './domain/login-throttle.js';

export interface AttemptLimit {
  key: string;
  freeAttempts: number;
}

@Injectable()
export class LoginThrottleRepository {
  constructor(private readonly database: DatabaseService) {}

  /** Counts the attempt for every limit, or for none and returns when the block ends. */
  countUnlessBlocked(limits: AttemptLimit[], now: Date): Promise<Date | undefined> {
    return this.database.$transaction(async (transaction) => {
      const states: (AttemptLimit & { state: ThrottleState })[] = [];
      for (const limit of limits) {
        const { key } = limit;
        const firstState = { key, attempts: 0, lastAttemptAt: now };
        await transaction.loginThrottle.createMany({ data: firstState, skipDuplicates: true });
        // An update that changes nothing locks the row until the transaction ends.
        const state = await transaction.loginThrottle.update({
          where: { key },
          data: { attempts: { increment: 0 } },
        });
        const blockedUntil = activeBlock(state, now);
        if (blockedUntil) return blockedUntil;
        states.push({ ...limit, state });
      }

      for (const { key, freeAttempts, state } of states) {
        const data = countAttempt(state, freeAttempts, now);
        await transaction.loginThrottle.update({ where: { key }, data });
      }
      return undefined;
    });
  }

  async clear(keys: string[]): Promise<void> {
    await this.database.loginThrottle.deleteMany({ where: { key: { in: keys } } });
  }

  async deleteForgotten(now: Date): Promise<void> {
    await this.database.loginThrottle.deleteMany({
      where: { lastAttemptAt: { lte: forgetBefore(now) } },
    });
  }
}
