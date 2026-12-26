import { Injectable } from '@nestjs/common';
import type { AnswerResult, DueReviews, ReviewAnswer } from '@wortix/contracts';
import { CardService } from '../review/card.service.js';
import { buildQuestion, buildWordCard } from './domain/build-question.js';
import { gradeAnswer } from './domain/grade-answer.js';
import { TaughtWordsService } from './taught-words.service.js';

@Injectable()
export class ReviewSessionService {
  constructor(
    private readonly taughtWords: TaughtWordsService,
    private readonly cards: CardService,
  ) {}

  async findDue(userId: string, now: Date): Promise<DueReviews> {
    const paused = await this.taughtWords.findPausedIds(userId);
    const [total, cards] = await Promise.all([
      this.cards.countDue(userId, now, paused),
      this.cards.findDue(userId, now, paused),
    ]);
    const words = await this.taughtWords.findInOrder(cards.map(({ wordId }) => wordId));
    const reviews = cards.flatMap(({ id, wordId, type }) => {
      const word = words.get(wordId);
      return word ? [{ cardId: id, question: buildQuestion(type, word) }] : [];
    });
    return { total, reviews };
  }

  async answer(
    userId: string,
    cardId: string,
    { answer, durationMs }: ReviewAnswer,
    now: Date,
  ): Promise<AnswerResult> {
    const card = await this.cards.findDueCard(userId, cardId, now);
    const word = await this.taughtWords.getWord(userId, card.wordId);
    const grade = gradeAnswer(card.type, word, answer);
    await this.cards.recordReview(card, { isCorrect: grade.isCorrect, durationMs }, now);
    return { ...grade, word: buildWordCard(word) };
  }
}
