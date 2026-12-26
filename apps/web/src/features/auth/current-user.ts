import { currentUserSchema, type CurrentUser } from '@wortix/contracts';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { toApiError } from '../../lib/api-client';
import { apiOrigin } from '../../lib/api-origin';

/** Asks the API, because only the API knows whether a session is still valid. */
export const findCurrentUser = cache(async (): Promise<CurrentUser | undefined> => {
  const response = await fetch(`${apiOrigin()}/api/v1/auth/me`, {
    headers: { cookie: (await cookies()).toString() },
    cache: 'no-store',
  });
  if (response.status === 401) return undefined;
  if (!response.ok) throw await toApiError(response);
  return currentUserSchema.parse(await response.json());
});
