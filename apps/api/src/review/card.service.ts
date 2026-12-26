import { Injectable } from '@nestjs/common';
import { ProblemError } from '../common/problem-error.js';
import { CardRepository, type CardKey, type LogEntry, type StoredCard } from './card.repository.js';
import { mixCards } from './domain/mix-cards.js';
import { scheduleReview } from './domain/schedule-review.js';

const MAX_REVIEWS_PER_REQUEST = 60;

const cardNotDue = () => new ProblemError(409, 'CARD_NOT_DUE', 'This card is not due');

/** Decides when a question comes back. It does not know what the question looks like. */
@Injectable()
export class CardService {
  constructor(private readonly repository: CardRepository) {}

  /** The first answer while learning decides when the word comes back. Later ones are practice. */
  recordFirstAnswer(key: CardKey, log: LogEntry, now: Date): Promise<void> {
    return this.repository.create(key, scheduleReview(null, log.isCorrect, now), log);
  }

  async findDueCard(userId: string, cardId: string, now: Date): Promise<StoredCard> {
    const card = await this.repository.findDueById(userId, cardId, now);
    if (!card) throw cardNotDue();
    return card;
  }

  async recordReview(card: StoredCard, log: LogEntry, now: Date): Promise<void> {
    const schedule = scheduleReview(card, log.isCorrect, now);
    if (!(await this.repository.update(card, schedule, log))) throw cardNotDue();
  }

  countDue(userId: string, now: Date, pausedWordIds: string[]): Promise<number> {
    return this.repository.countDue(userId, now, pausedWordIds);
  }

  async findDue(userId: string, now: Date, pausedWordIds: string[]) {
    return mixCards(
      await this.repository.findDue(userId, now, pausedWordIds, MAX_REVIEWS_PER_REQUEST),
    );
  }
}
