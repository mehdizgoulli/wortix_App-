import { DefaultScheduler, Rating, State } from 'ts-fsrs';
import { startOfStudyDay } from '../../common/study-day.js';

export interface Memory {
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  lastReviewedAt: Date;
}

export interface Schedule extends Memory {
  dueAt: Date;
}

/** FSRS-6 plans in whole days, as this app does. No chance, so the same answers give the same plan. */
const scheduler = await DefaultScheduler({
  version: 'FSRS-6',
  enableShortTerm: false,
  enableFuzz: false,
});

/** Without `memory` this is the first answer ever. Only the result counts, not how it felt. */
export function scheduleReview(memory: Memory | null, isCorrect: boolean, now: Date): Schedule {
  const { card } = scheduler.review({
    card: memory ? toCard(memory) : scheduler.newCard({ now }),
    grade: isCorrect ? Rating.Good : Rating.Again,
    now,
  });
  // Every mistake is tomorrow's exercise, even if FSRS would wait longer.
  const days = isCorrect ? Math.max(1, card.scheduledDays) : 1;
  return {
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    lastReviewedAt: now,
    dueAt: startOfStudyDay(now, days),
  };
}

const toCard = ({ stability, difficulty, reps, lapses, lastReviewedAt }: Memory) => ({
  ...scheduler.newCard({ now: lastReviewedAt }),
  stability,
  difficulty,
  reps,
  lapses,
  state: State.Review,
  scheduleStatus: 'review' as const,
  lastReviewAt: lastReviewedAt,
});
