import { ApiError } from '../../lib/api-client';
import { de } from '../../messages/de';

const texts = de.login.errors;

const waitingText = (seconds: number): string => {
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? texts.waitOneMinute : texts.waitMinutes(minutes);
};

export function loginErrorText(error: unknown): string {
  if (!(error instanceof ApiError)) return texts.offline;
  switch (error.code) {
    case 'LOGIN_FAILED':
      return texts.wrong;
    case 'VALIDATION_FAILED':
      return texts.invalid;
    case 'TOO_MANY_LOGINS':
      return waitingText(error.retryAfterSeconds ?? 60);
    case 'WRONG_ORIGIN':
      return texts.wrongAddress;
    default:
      return texts.unknown;
  }
}
