import { describe, expect, it } from 'vitest';
import { activeBlock, countAttempt, type ThrottleState } from './login-throttle.js';

const NOW = new Date('2026-12-26T12:00:00Z');
const FREE = 5;
const HOUR_MS = 3_600_000;

const stateWith = (attempts: number, hoursAgo = 0): ThrottleState => ({
  attempts,
  lastAttemptAt: new Date(NOW.getTime() - hoursAgo * HOUR_MS),
  blockedUntil: null,
});

const secondsBlockedAfter = (state: ThrottleState): number => {
  const { blockedUntil } = countAttempt(state, FREE, NOW);
  return blockedUntil ? (blockedUntil.getTime() - NOW.getTime()) / 1000 : 0;
};

describe('countAttempt', () => {
  it.each([
    [1, 0],
    [4, 0],
    [5, 30],
    [6, 60],
    [7, 120],
    [9, 480],
    [10, 900],
    [1000, 900],
    [5000, 900],
  ])('after attempt %i the next one waits %i seconds', (attempt, seconds) => {
    expect(secondsBlockedAfter(stateWith(attempt - 1))).toBe(seconds);
  });

  it('starts again after a day without an attempt', () => {
    expect(countAttempt(stateWith(50, 24), FREE, NOW).attempts).toBe(1);
    expect(countAttempt(stateWith(50, 23), FREE, NOW).attempts).toBe(51);
  });
});

describe('activeBlock', () => {
  it.each([
    ['without a block', null, undefined],
    ['before the end', new Date(NOW.getTime() + 1), new Date(NOW.getTime() + 1)],
    ['at the end', NOW, undefined],
  ])('is right %s', (_case, blockedUntil, expected) => {
    expect(activeBlock({ ...stateWith(5), blockedUntil }, NOW)).toEqual(expected);
  });
});
