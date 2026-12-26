'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ErrorText } from '../../components/ui/error-text';
import { ApiError, postToApi } from '../../lib/api-client';
import { de } from '../../messages/de';

const isAlreadyLoggedOut = (error: unknown): boolean =>
  error instanceof ApiError && error.code === 'UNAUTHENTICATED';

export function UserMenu({ email }: { email: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();

  const logOut = async (path: '/auth/logout' | '/auth/logout-all') => {
    setError(undefined);
    try {
      await postToApi(path);
    } catch (failure) {
      if (!isAlreadyLoggedOut(failure)) {
        setError(de.userMenu.failed);
        return;
      }
    }
    router.replace('/anmelden');
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line pb-3 text-base">
      <span className="mr-auto text-ink-muted">{email}</span>
      <button type="button" onClick={() => void logOut('/auth/logout')} className="underline">
        {de.userMenu.logOut}
      </button>
      <button type="button" onClick={() => void logOut('/auth/logout-all')} className="underline">
        {de.userMenu.logOutEverywhere}
      </button>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
