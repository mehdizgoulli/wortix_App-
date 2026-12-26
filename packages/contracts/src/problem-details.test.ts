import { describe, expect, it } from 'vitest';
import { problemDetailsSchema } from './problem-details.js';

const problem = { type: 'about:blank', title: 'Not Found', status: 404, code: 'NOT_FOUND' };

describe('problemDetailsSchema', () => {
  it('accepts a problem with a stable code', () => {
    expect(problemDetailsSchema.parse(problem)).toEqual(problem);
  });

  it('removes internal details that are not part of the contract', () => {
    const leaky = { ...problem, stack: 'Error: at /srv/app.js' };
    expect(problemDetailsSchema.parse(leaky)).toEqual(problem);
  });

  it.each([
    ['a success status', { ...problem, status: 200 }],
    ['a code written as a sentence', { ...problem, code: 'not found' }],
    ['a missing code', { type: 'about:blank', title: 'Not Found', status: 404 }],
  ])('rejects %s', (_case, invalid) => {
    expect(problemDetailsSchema.safeParse(invalid).success).toBe(false);
  });
});
