'use client';

import type { AnswerResult, Question } from '@wortix/contracts';
import { useEffect, useRef, useState } from 'react';
import { QuestionView } from './question-view';
import { ResultView } from './result-view';
import { SessionErrorView } from './session-error-view';
import { toSessionError, type SessionError } from './session-error';

const MAX_DURATION_MS = 3_600_000;

export interface AnswerToSend {
  answer: string;
  durationMs: number;
}

interface QuestionStepProps<T extends AnswerResult> {
  question: Question;
  comesBack: string;
  send: (answer: AnswerToSend) => Promise<T>;
  onDone: (result: T) => void;
  /** The word is not asked any more: it was reported, or the task is outdated. */
  onSkip: () => void;
}

/** One question from the first look to "Weiter". Give it a new `key` for every question. */
export function QuestionStep<T extends AnswerResult>({
  question,
  comesBack,
  send,
  onDone,
  onSkip,
}: QuestionStepProps<T>) {
  const [answered, setAnswered] = useState<{ answer: string; result: T }>();
  const [error, setError] = useState<SessionError>();
  const [isReported, setIsReported] = useState(false);
  const shownAt = useRef(0);
  const isSending = useRef(false);

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  const submit = async (answer: string) => {
    if (isSending.current) return;
    isSending.current = true;
    setError(undefined);
    const durationMs = Math.round(performance.now() - shownAt.current);
    try {
      const result = await send({ answer, durationMs: Math.min(durationMs, MAX_DURATION_MS) });
      setAnswered({ answer, result });
    } catch (failure) {
      setError(toSessionError(failure));
    }
    isSending.current = false;
  };

  if (answered) {
    return (
      <ResultView
        question={question}
        answer={answered.answer}
        result={answered.result}
        comesBack={comesBack}
        onReported={() => {
          setIsReported(true);
        }}
        onContinue={() => {
          if (isReported) onSkip();
          else onDone(answered.result);
        }}
      />
    );
  }
  return (
    <>
      {!error?.isOutdated && (
        <QuestionView question={question} onAnswer={(answer) => void submit(answer)} />
      )}
      <SessionErrorView error={error} onSkip={onSkip} />
    </>
  );
}
