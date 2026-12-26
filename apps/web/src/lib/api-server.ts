import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { toApiError, type Schema } from './api-client';
import { apiOrigin } from './api-origin';

/** For server components. Passes the session cookie of this request on. */
export async function getFromApi<T>(path: `/${string}`, schema: Schema<T>): Promise<T> {
  const response = await fetch(`${apiOrigin()}/api/v1${path}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: 'no-store',
  });
  if (response.status === 401) redirect('/anmelden');
  if (!response.ok) throw await toApiError(response);
  return schema.parse(await response.json());
}
