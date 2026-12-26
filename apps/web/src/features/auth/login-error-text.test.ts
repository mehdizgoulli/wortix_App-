import { describe, expect, it } from 'vitest';
import { ApiError } from '../../lib/api-client';
import { loginErrorText } from './login-error-text';

describe('loginErrorText', () => {
  it.each([
    [new ApiError('LOGIN_FAILED'), 'ist falsch'],
    [new ApiError('VALIDATION_FAILED'), 'E-Mail-Adresse'],
    [new ApiError('TOO_MANY_LOGINS', 30), 'eine Minute'],
    [new ApiError('TOO_MANY_LOGINS', 61), '2 Minuten'],
    [new ApiError('WRONG_ORIGIN'), 'falsche Adresse'],
    [new ApiError('INTERNAL_ERROR'), 'nicht geklappt'],
    [new TypeError('Failed to fetch'), 'Keine Verbindung'],
  ])('explains %s', (error, text) => {
    expect(loginErrorText(error)).toContain(text);
  });
});
