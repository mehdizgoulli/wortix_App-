'use client';

import { actionClassName, MessagePage } from '../components/ui/message-page';
import { de } from '../messages/de';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <MessagePage title={de.error.title}>
      <p role="alert">{de.error.text}</p>
      <button type="button" onClick={reset} className={actionClassName}>
        {de.error.action}
      </button>
    </MessagePage>
  );
}
