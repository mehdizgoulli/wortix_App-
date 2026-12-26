'use client';

import { useRouter } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';
import { ErrorText } from '../../components/ui/error-text';
import { actionClassName } from '../../components/ui/message-page';
import { TextField } from '../../components/ui/text-field';
import { postToApi } from '../../lib/api-client';
import { de } from '../../messages/de';
import { loginErrorText } from './login-error-text';

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [isSending, setIsSending] = useState(false);

  const logIn = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;
    setError(undefined);
    setIsSending(true);
    try {
      await postToApi('/auth/login', Object.fromEntries(new FormData(event.currentTarget)));
      router.replace('/');
      router.refresh();
    } catch (failure) {
      setError(loginErrorText(failure));
      setIsSending(false);
    }
  };

  return (
    // `post` keeps the password out of the address if the page is sent before React is ready.
    <form
      method="post"
      onSubmit={(event) => void logIn(event)}
      className="flex w-full max-w-md flex-col gap-5"
    >
      <TextField label={de.login.email} name="email" type="email" autoComplete="username" />
      <TextField
        label={de.login.password}
        name="password"
        type="password"
        autoComplete="current-password"
      />
      <TextField
        label={de.login.code}
        hint={de.login.codeHint}
        name="code"
        type="text"
        autoComplete="one-time-code"
      />
      <ErrorText>{error}</ErrorText>
      <button type="submit" aria-disabled={isSending} className={actionClassName}>
        {isSending ? de.login.sending : de.login.submit}
      </button>
    </form>
  );
}
