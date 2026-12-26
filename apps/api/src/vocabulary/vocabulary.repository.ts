import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../core/database.service.js';
import type { QuestionKind } from './domain/grade-answer.js';

export type LearningStep = QuestionKind | 'FERTIG';

export interface StartedWord {
  wordId: string;
  step: LearningStep;
  startedAt: Date;
}

@Injectable()
export class VocabularyRepository {
  constructor(private readonly database: DatabaseService) {}

  findStartedWords(userId: string): Promise<StartedWord[]> {
    return this.database.userWord.findMany({
      where: { userId },
      select: { wordId: true, step: true, startedAt: true },
      orderBy: { startedAt: 'asc' },
    });
  }

  findStartedWord(userId: string, wordId: string): Promise<StartedWord | null> {
    return this.database.userWord.findUnique({
      where: { userId_wordId: { userId, wordId } },
      select: { wordId: true, step: true, startedAt: true },
    });
  }

  /** Does nothing if the word was already started. */
  async startWord(userId: string, wordId: string, now: Date): Promise<void> {
    await this.database.userWord.createMany({
      data: { userId, wordId, step: 'ARTIKEL', startedAt: now },
      skipDuplicates: true,
    });
  }

  /** False if another request was faster. */
  async moveStep(
    userId: string,
    wordId: string,
    from: LearningStep,
    to: LearningStep,
  ): Promise<boolean> {
    const { count } = await this.database.userWord.updateMany({
      where: { userId, wordId, step: from },
      data: { step: to },
    });
    return count === 1;
  }

  async reportWord(userId: string, wordId: string, now: Date): Promise<void> {
    await this.database.wordReport.createMany({
      data: { userId, wordId, reportedAt: now },
      skipDuplicates: true,
    });
  }

  async findReportedIds(userId: string): Promise<string[]> {
    const rows = await this.database.wordReport.findMany({
      where: { userId },
      select: { wordId: true },
    });
    return rows.map(({ wordId }) => wordId);
  }
}
