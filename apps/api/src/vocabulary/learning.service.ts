import { Injectable } from '@nestjs/common';
import type {
  LearningAnswer,
  LearningResult,
  LearningTask,
  NextQuestion,
  Today,
} from '@wortix/contracts';
import { ProblemError } from '../common/problem-error.js';
import { startOfStudyDay } from '../common/study-day.js';
import type { TaughtWord } from '../lexicon/domain/taught-word.js';
import { WordRepository } from '../lexicon/word.repository.js';
import { CardService } from '../review/card.service.js';
import { buildQuestion, buildWordCard } from './domain/build-question.js';
import { chooseNewWords, NEW_WORDS_PER_DAY, newWordGoal } from './domain/choose-new-words.js';
import { gradeAnswer } from './domain/grade-answer.js';
import { TaughtWordsService } from './taught-words.service.js';
import {
  VocabularyRepository,
  type LearningStep,
  type StartedWord,
} from './vocabulary.repository.js';

const NEXT_STEP = { ARTIKEL: 'BEDEUTUNG', BEDEUTUNG: 'SATZ', SATZ: 'FERTIG' } as const;

/** More than needed, because some words are left out when they are easily mixed up. */
const CANDIDATES = NEW_WORDS_PER_DAY * 4;

const wrongStep = () => new ProblemError(409, 'WRONG_STEP', 'This step is not the next one');

const questionFor = (step: LearningStep, word: TaughtWord) =>
  step === 'FERTIG' ? null : buildQuestion(step, word);

@Injectable()
export class LearningService {
  constructor(
    private readonly repository: VocabularyRepository,
    private readonly taughtWords: TaughtWordsService,
    private readonly words: WordRepository,
    private readonly cards: CardService,
  ) {}

  async getToday(userId: string, now: Date): Promise<Today> {
    const [started, paused] = await Promise.all([
      this.repository.findStartedWords(userId),
      this.taughtWords.findPausedIds(userId),
    ]);
    const dueReviews = await this.cards.countDue(userId, now, paused);
    const unfinished = started.filter(
      ({ step, wordId }) => step !== 'FERTIG' && !paused.includes(wordId),
    );
    const startedToday = started.filter(({ startedAt }) => startedAt >= startOfStudyDay(now));
    const byId = await this.taughtWords.findInOrder(
      [...unfinished, ...startedToday].map(({ wordId }) => wordId),
    );

    const candidates = await this.words.findNext(
      [...started.map(({ wordId }) => wordId), ...paused],
      CANDIDATES,
    );
    const newWords = chooseNewWords(
      candidates,
      startedToday.flatMap(({ wordId }) => byId.get(wordId) ?? []),
      newWordGoal(dueReviews) - startedToday.length,
    );
    return {
      dueReviews,
      tasks: [...toTasks(unfinished, byId), ...newWords.map(toFirstTask)],
    };
  }

  async start(userId: string, wordId: string, now: Date): Promise<NextQuestion> {
    const word = await this.taughtWords.getWord(userId, wordId);
    await this.repository.startWord(userId, wordId, now);
    const started = await this.repository.findStartedWord(userId, wordId);
    return { next: questionFor(started?.step ?? 'ARTIKEL', word) };
  }

  async answer(
    userId: string,
    wordId: string,
    { step, answer, durationMs }: LearningAnswer,
    now: Date,
  ): Promise<LearningResult> {
    const word = await this.taughtWords.getWord(userId, wordId);
    const started = await this.repository.findStartedWord(userId, wordId);
    if (started?.step !== step) throw wrongStep();

    const grade = gradeAnswer(step, word, answer);
    if (step !== 'SATZ') {
      const log = { isCorrect: grade.isCorrect, durationMs };
      await this.cards.recordFirstAnswer({ userId, wordId, type: step }, log, now);
    }
    const nextStep = grade.isCorrect ? NEXT_STEP[step] : step;
    if (grade.isCorrect && !(await this.repository.moveStep(userId, wordId, step, nextStep))) {
      throw wrongStep();
    }
    return { ...grade, word: buildWordCard(word), next: questionFor(nextStep, word) };
  }
}

const toFirstTask = (word: TaughtWord): LearningTask => ({
  kind: 'SEHEN',
  wordId: word.id,
  word: buildWordCard(word),
});

const toTasks = (started: StartedWord[], byId: Map<string, TaughtWord>): LearningTask[] =>
  started.flatMap(({ wordId, step }) => {
    const word = byId.get(wordId);
    return (word && questionFor(step, word)) ?? [];
  });
