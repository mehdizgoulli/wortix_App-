import { problemDetailsSchema } from '@wortix/contracts';

/** An answer from the API that is not a success. `code` is mapped to a German text. */
export class ApiError extends Error {
  override name = 'ApiError';

  constructor(
    readonly code: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(code);
  }
}

export async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => undefined);
  const problem = problemDetailsSchema.safeParse(body);
  const retryAfter = Number(response.headers.get('retry-after'));
  return new ApiError(
    problem.success ? problem.data.code : 'UNKNOWN',
    ...(retryAfter > 0 ? [retryAfter] : []),
  );
}

/** For the browser. The session cookie goes along by itself. */
export async function postToApi(path: `/${string}`, body?: unknown): Promise<void> {
  const response = await fetch(`/api/v1${path}`, {
    method: 'POST',
    ...(body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw await toApiError(response);
}
