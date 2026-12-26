import { STATUS_CODES } from 'node:http';
import type { ProblemDetails } from '@wortix/contracts';
import { ProblemError } from './problem-error.js';

/** Nest exceptions and body-parser errors both carry a numeric `status`. */
const clientErrorStatus = (error: unknown): number | undefined => {
  if (typeof error !== 'object' || error === null || !('status' in error)) return undefined;
  const { status } = error;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : undefined;
};

const problem = (status: number, code: string, title: string): ProblemDetails => ({
  type: 'about:blank',
  title,
  status,
  code,
});

export function toProblemDetails(error: unknown): ProblemDetails {
  if (error instanceof ProblemError) return problem(error.status, error.code, error.message);

  // The original message can hold internal details or user input, so it is never used.
  const status = clientErrorStatus(error);
  if (status === undefined) return problem(500, 'INTERNAL_ERROR', 'Internal Server Error');

  const title = STATUS_CODES[status] ?? 'Client Error';
  return problem(status, title.toUpperCase().replace(/[^A-Z0-9]+/g, '_'), title);
}
