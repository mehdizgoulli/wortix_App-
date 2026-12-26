import { NotFoundException } from '@nestjs/common';
import { problemDetailsSchema } from '@wortix/contracts';
import { describe, expect, it } from 'vitest';
import { ProblemError } from './problem-error.js';
import { toProblemDetails } from './to-problem-details.js';

describe('toProblemDetails', () => {
  it('keeps the code of an expected failure', () => {
    const problem = toProblemDetails(new ProblemError(409, 'WRONG_STATE', 'Wrong state'));

    expect(problem).toMatchObject({ status: 409, code: 'WRONG_STATE', title: 'Wrong state' });
  });

  it('replaces the message of a framework error', () => {
    const problem = toProblemDetails(new NotFoundException('Cannot GET /secret'));

    expect(problem).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  it.each([
    ['an unknown error', new Error('password=hunter2')],
    ['an error with a server status', Object.assign(new Error('db'), { status: 502 })],
    ['a thrown string', 'boom'],
  ])('hides the details of %s', (_case, error) => {
    expect(toProblemDetails(error)).toMatchObject({
      status: 500,
      code: 'INTERNAL_ERROR',
      title: 'Internal Server Error',
    });
  });

  it.each([400, 413, 414, 418, 422, 499])('creates a valid contract for status %i', (status) => {
    expect(problemDetailsSchema.safeParse(toProblemDetails({ status })).success).toBe(true);
  });
});
