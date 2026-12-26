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

type ApiPath = `/${string}`;

/** What a schema from `@wortix/contracts` can do. */
export interface Schema<T> {
  parse(value: unknown): T;
}

/** For the browser. The session cookie goes along by itself. */
async function post(path: ApiPath, body: unknown): Promise<Response> {
  const response = await fetch(`/api/v1${path}`, {
    method: 'POST',
    ...(body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw await toApiError(response);
  return response;
}

export async function postToApi(path: ApiPath, body?: unknown): Promise<void> {
  await post(path, body);
}

export async function postForResult<T>(
  path: ApiPath,
  schema: Schema<T>,
  body?: unknown,
): Promise<T> {
  return schema.parse(await (await post(path, body)).json());
}
