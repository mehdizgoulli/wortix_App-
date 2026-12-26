import { describe, expect, it } from 'vitest';
import { ApiError } from '../../lib/api-client';
import { toSessionError } from './session-error';

describe('toSessionError', () => {
  it.each(['WRONG_STEP', 'CARD_NOT_DUE', 'WORD_NOT_FOUND'])(
    'lets the learner go on after %s',
    (code) => {
      expect(toSessionError(new ApiError(code)).isOutdated).toBe(true);
    },
  );

  it('explains a missing connection and an ended session', () => {
    expect(toSessionError(new TypeError('Failed to fetch')).text).toContain('Keine Verbindung');
    expect(toSessionError(new ApiError('UNAUTHENTICATED')).text).toContain('nicht mehr angemeldet');
    expect(toSessionError(new ApiError('INTERNAL_ERROR')).isOutdated).toBe(false);
  });
});
