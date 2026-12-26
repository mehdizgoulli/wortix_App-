'use client';

import { nextQuestionSchema, type Question, type WordCard } from '@wortix/contracts';
import { useRef, useState } from 'react';
import { actionClassName } from '../../components/ui/message-page';
import { postForResult } from '../../lib/api-client';
import { de } from '../../messages/de';
import { SessionErrorView } from './session-error-view';
import { toSessionError, type SessionError } from './session-error';
import { focusOnMount, useKeys } from './use-keys';
import { WordDetails } from './word-details';

interface NewWordStepProps {
  word: WordCard;
  onDone: (next: Question | null) => void;
}

export function NewWordStep({ word, onDone }: NewWordStepProps) {
  const [error, setError] = useState<SessionError>();
  const [isReported, setIsReported] = useState(false);
  const isSending = useRef(false);

  const start = async () => {
    if (isReported) {
      onDone(null);
      return;
    }
    if (isSending.current) return;
    isSending.current = true;
    setError(undefined);
    try {
      const path = `/vocabulary/words/${word.id}/start` as const;
      onDone((await postForResult(path, nextQuestionSchema)).next);
    } catch (failure) {
      setError(toSessionError(failure));
    }
    isSending.current = false;
  };
  useKeys({ Enter: error?.isOutdated ? undefined : () => void start() });

  return (
    <div className="flex flex-col items-start gap-5">
      <h2 ref={focusOnMount} tabIndex={-1} className="text-xl font-medium outline-none">
        {de.words.newWord}
      </h2>
      <WordDetails
        word={word}
        onReported={() => {
          setIsReported(true);
        }}
      />
      {!error?.isOutdated && (
        <button type="button" onClick={() => void start()} className={actionClassName}>
          {de.words.next}
        </button>
      )}
      <SessionErrorView
        error={error}
        onSkip={() => {
          onDone(null);
        }}
      />
    </div>
  );
}
