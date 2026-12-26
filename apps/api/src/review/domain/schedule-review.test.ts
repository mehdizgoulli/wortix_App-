import { describe, expect, it } from 'vitest';
import { scheduleReview, type Schedule } from './schedule-review.js';

const NOW = new Date('2026-12-26T18:00:00Z');

const daysUntilDue = ({ dueAt }: Schedule, from: Date): number =>
  Math.ceil((dueAt.getTime() - from.getTime()) / 86_400_000);

describe('scheduleReview', () => {
  it('brings a new word back after a few days, at midnight in Berlin', () => {
    const schedule = scheduleReview(null, true, NOW);

    expect(schedule.dueAt.toISOString()).toBe('2026-12-28T23:00:00.000Z');
    expect(schedule).toMatchObject({ reps: 1, lapses: 0, lastReviewedAt: NOW });
  });

  it('waits longer after every right answer', () => {
    const first = scheduleReview(null, true, NOW);
    const second = scheduleReview(first, true, first.dueAt);
    const third = scheduleReview(second, true, second.dueAt);

    const waits = [
      daysUntilDue(first, NOW),
      daysUntilDue(second, first.dueAt),
      daysUntilDue(third, second.dueAt),
    ];
    expect(waits).toEqual(waits.toSorted((a, b) => a - b));
    expect(new Set(waits).size).toBe(3);
  });

  it('brings every mistake back tomorrow, also for a well-known word', () => {
    const TOMORROW = '2026-12-26T23:00:00.000Z';
    const wellKnown = { stability: 200, difficulty: 3, reps: 8, lapses: 0 };
    const lastReviewedAt = new Date('2026-06-01T10:00:00Z');

    expect(scheduleReview(null, false, NOW).dueAt.toISOString()).toBe(TOMORROW);
    const lapsed = scheduleReview({ ...wellKnown, lastReviewedAt }, false, NOW);
    expect(lapsed.dueAt.toISOString()).toBe(TOMORROW);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.stability).toBeLessThan(wellKnown.stability);
  });

  it('rewards a right answer after a long break', () => {
    const memory = scheduleReview(null, true, NOW);
    const onTime = scheduleReview(memory, true, memory.dueAt);
    const weekLate = scheduleReview(
      memory,
      true,
      new Date(memory.dueAt.getTime() + 7 * 86_400_000),
    );

    expect(weekLate.stability).toBeGreaterThan(onTime.stability);
  });
});
