import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../core/database.service.js';
import type { Memory, Schedule } from './domain/schedule-review.js';

export type CardType = 'ARTIKEL' | 'BEDEUTUNG';

export interface CardKey {
  userId: string;
  wordId: string;
  type: CardType;
}

export interface StoredCard extends CardKey, Memory {
  id: string;
}

export interface LogEntry {
  isCorrect: boolean;
  durationMs: number;
}

@Injectable()
export class CardRepository {
  constructor(private readonly database: DatabaseService) {}

  /** Does nothing if the card exists, so sending an answer twice is harmless. */
  async create(key: CardKey, schedule: Schedule, log: LogEntry): Promise<void> {
    const id = randomUUID();
    await this.database.$transaction(async (transaction) => {
      const { count } = await transaction.card.createMany({
        data: { id, ...key, ...schedule },
        skipDuplicates: true,
      });
      if (count === 0) return;
      await transaction.reviewLog.create({
        data: { cardId: id, reviewedAt: schedule.lastReviewedAt, ...log },
      });
    });
  }

  /** False if the card was answered in the meantime. */
  async update(card: StoredCard, schedule: Schedule, log: LogEntry): Promise<boolean> {
    return this.database.$transaction(async (transaction) => {
      const { count } = await transaction.card.updateMany({
        where: { id: card.id, userId: card.userId, reps: card.reps },
        data: schedule,
      });
      if (count === 0) return false;
      await transaction.reviewLog.create({
        data: { cardId: card.id, reviewedAt: schedule.lastReviewedAt, ...log },
      });
      return true;
    });
  }

  findDueById(userId: string, id: string, now: Date): Promise<StoredCard | null> {
    return this.database.card.findFirst({
      where: { id, userId, dueAt: { lte: now } },
      omit: { dueAt: true },
    });
  }

  findDue(userId: string, now: Date, pausedWordIds: string[], limit: number) {
    return this.database.card.findMany({
      where: { userId, dueAt: { lte: now }, wordId: { notIn: pausedWordIds } },
      select: { id: true, wordId: true, type: true },
      orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
      take: limit,
    });
  }

  countDue(userId: string, now: Date, pausedWordIds: string[]): Promise<number> {
    return this.database.card.count({
      where: { userId, dueAt: { lte: now }, wordId: { notIn: pausedWordIds } },
    });
  }
}
