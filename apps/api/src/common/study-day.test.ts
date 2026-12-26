import { describe, expect, it } from 'vitest';
import { startOfStudyDay } from './study-day.js';

const start = (moment: string, daysLater?: number) =>
  startOfStudyDay(new Date(moment), daysLater).toISOString();

describe('startOfStudyDay', () => {
  it('changes the day at midnight in Berlin, not in UTC', () => {
    expect(start('2026-12-26T22:59:59Z')).toBe('2026-12-25T23:00:00.000Z');
    expect(start('2026-12-26T23:00:00Z')).toBe('2026-12-26T23:00:00.000Z');
    expect(start('2026-07-10T22:00:00Z')).toBe('2026-07-10T22:00:00.000Z');
  });

  it('counts calendar days when summer time begins and ends', () => {
    // Clocks change on 28 March 2027 and on 31 October 2027.
    expect(start('2027-03-27T12:00:00Z', 1)).toBe('2027-03-27T23:00:00.000Z');
    expect(start('2027-03-27T12:00:00Z', 2)).toBe('2027-03-28T22:00:00.000Z');
    expect(start('2027-03-28T12:00:00Z')).toBe('2027-03-27T23:00:00.000Z');
    expect(start('2027-10-30T12:00:00Z', 1)).toBe('2027-10-30T22:00:00.000Z');
    expect(start('2027-10-30T12:00:00Z', 2)).toBe('2027-10-31T23:00:00.000Z');
    expect(start('2027-10-31T12:00:00Z')).toBe('2027-10-30T22:00:00.000Z');
  });

  it('goes over the end of a year', () => {
    expect(start('2026-12-30T12:00:00Z', 3)).toBe('2027-01-01T23:00:00.000Z');
  });
});
