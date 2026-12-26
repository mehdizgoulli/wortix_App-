const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const SESSION_IDLE_MS = 7 * DAY_MS;
export const SESSION_MAX_MS = 30 * DAY_MS;
/** Saves a database write on almost every request. */
const TOUCH_AFTER_MS = HOUR_MS;

export interface SessionTimes {
  createdAt: Date;
  lastSeenAt: Date;
}

export const isSessionExpired = ({ createdAt, lastSeenAt }: SessionTimes, now: Date): boolean =>
  now.getTime() - lastSeenAt.getTime() >= SESSION_IDLE_MS ||
  now.getTime() - createdAt.getTime() >= SESSION_MAX_MS;

export const shouldTouchSession = ({ lastSeenAt }: SessionTimes, now: Date): boolean =>
  now.getTime() - lastSeenAt.getTime() >= TOUCH_AFTER_MS;
