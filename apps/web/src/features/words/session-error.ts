import { ApiError } from '../../lib/api-client';
import { de } from '../../messages/de';

export interface SessionError {
  text: string;
  /** Trying again does not help, so the learner goes on with the next task. */
  isOutdated: boolean;
}

const OUTDATED_CODES = new Set(['WRONG_STEP', 'CARD_NOT_DUE', 'WORD_NOT_FOUND']);

export function toSessionError(error: unknown): SessionError {
  const { errors } = de.words;
  if (!(error instanceof ApiError)) return { text: errors.offline, isOutdated: false };
  if (OUTDATED_CODES.has(error.code)) return { text: errors.outdated, isOutdated: true };
  const text = error.code === 'UNAUTHENTICATED' ? errors.loggedOut : errors.unknown;
  return { text, isOutdated: false };
}
