/** The learner's day. Stored times are UTC. */
const TIME_ZONE = 'Europe/Berlin';

const DAY_MS = 86_400_000;

const berlinClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** The Berlin wall clock at this moment, written as if it were UTC. */
function wallClock(moment: Date): number {
  const parts = new Map(
    berlinClock.formatToParts(moment).map(({ type, value }) => [type, Number(value)]),
  );
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.get(type) ?? 0;
  return Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
}

/** Midnight in Berlin, this many calendar days after the day of `moment`. */
export function startOfStudyDay(moment: Date, daysLater = 0): Date {
  const midnight = Math.floor(wallClock(moment) / DAY_MS + daysLater) * DAY_MS;
  // The clock changes at 1:00 UTC, so the offset at the first guess is the one at midnight.
  const guess = new Date(midnight - DAY_MS / 12);
  return new Date(midnight - (wallClock(guess) - guess.getTime()));
}
