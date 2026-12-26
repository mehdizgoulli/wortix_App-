import { describe, expect, it } from 'vitest';
import { isSessionExpired, shouldTouchSession } from './session-lifetime.js';

const NOW = new Date('2026-12-26T12:00:00Z');
const HOUR = 1 / 24;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000);
const session = (createdDaysAgo: number, seenDaysAgo: number) => ({
  createdAt: daysAgo(createdDaysAgo),
  lastSeenAt: daysAgo(seenDaysAgo),
});

describe('isSessionExpired', () => {
  it.each([
    ['is new', session(0, 0), false],
    ['was used just under 7 days ago', session(8, 6.99), false],
    ['was not used for 7 days', session(8, 7), true],
    ['is used daily but just under 30 days old', session(29.99, 0), false],
    ['is used daily but 30 days old', session(30, 0), true],
  ])('checks a session that %s', (_case, times, expired) => {
    expect(isSessionExpired(times, NOW)).toBe(expired);
  });
});

describe('shouldTouchSession', () => {
  it.each([
    ['half an hour', HOUR / 2, false],
    ['one hour', HOUR, true],
  ])('decides after %s', (_case, seenDaysAgo, touch) => {
    expect(shouldTouchSession(session(1, seenDaysAgo), NOW)).toBe(touch);
  });
});
