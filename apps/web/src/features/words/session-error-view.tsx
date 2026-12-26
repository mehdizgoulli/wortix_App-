'use client';

import { ErrorText } from '../../components/ui/error-text';
import { actionClassName } from '../../components/ui/message-page';
import { de } from '../../messages/de';
import type { SessionError } from './session-error';

interface SessionErrorViewProps {
  error: SessionError | undefined;
  onSkip: () => void;
}

export function SessionErrorView({ error, onSkip }: SessionErrorViewProps) {
  return (
    <>
      <ErrorText>{error?.text}</ErrorText>
      {error?.isOutdated && (
        <button type="button" autoFocus onClick={onSkip} className={actionClassName}>
          {de.words.next}
        </button>
      )}
    </>
  );
}
