import { Injectable } from '@nestjs/common';
import { ProblemError } from '../common/problem-error.js';
import type { TaughtWord } from '../lexicon/domain/taught-word.js';
import { WordRepository } from '../lexicon/word.repository.js';
import { VocabularyRepository } from './vocabulary.repository.js';

/** Knows which words may be shown. A reported word is not taught until it is checked. */
@Injectable()
export class TaughtWordsService {
  constructor(
    private readonly words: WordRepository,
    private readonly repository: VocabularyRepository,
  ) {}

  async findPausedIds(userId: string): Promise<string[]> {
    const [reported, notTaught] = await Promise.all([
      this.repository.findReportedIds(userId),
      this.words.findIdsNotTaught(),
    ]);
    return [...reported, ...notTaught];
  }

  async getWord(userId: string, wordId: string): Promise<TaughtWord> {
    const [word, reported] = await Promise.all([
      this.words.find(wordId),
      this.repository.findReportedIds(userId),
    ]);
    if (!word || reported.includes(wordId)) {
      throw new ProblemError(404, 'WORD_NOT_FOUND', 'Word not found');
    }
    return word;
  }

  /** In the order of `ids`. Words that are not taught are missing. */
  async findInOrder(ids: string[]): Promise<Map<string, TaughtWord>> {
    return new Map((await this.words.findMany(ids)).map((word) => [word.id, word]));
  }

  async report(userId: string, wordId: string, now: Date): Promise<void> {
    await this.getWord(userId, wordId);
    await this.repository.reportWord(userId, wordId, now);
  }
}
