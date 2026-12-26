import { describe, expect, it } from 'vitest';
import { findPasswordProblem } from './password-policy.js';

describe('findPasswordProblem', () => {
  it.each([
    ['11 characters', 'a'.repeat(11), 'TOO_SHORT'],
    ['11 emoji, which are 22 code units', '🔑'.repeat(11), 'TOO_SHORT'],
    ['12 characters', 'a'.repeat(12), undefined],
    ['128 characters', 'a'.repeat(128), undefined],
    ['129 characters', 'a'.repeat(129), 'TOO_LONG'],
  ])('checks %s', (_case, password, problem) => {
    expect(findPasswordProblem(password)).toBe(problem);
  });
});
