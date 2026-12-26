'use client';

import type { AnswerResult, Noun, Question } from '@wortix/contracts';
import { actionClassName } from '../../components/ui/message-page';
import { de } from '../../messages/de';
import { NounText } from './noun-text';
import { focusOnMount, useKeys } from './use-keys';
import { WordDetails } from './word-details';

interface ResultViewProps {
  question: Question;
  answer: string;
  result: AnswerResult;
  /** When a wrong question comes back. */
  comesBack: string;
  onReported: () => void;
  onContinue: () => void;
}

export function ResultView({
  question,
  answer,
  result,
  comesBack,
  onReported,
  onContinue,
}: ResultViewProps) {
  useKeys({ Enter: onContinue });
  const { isCorrect, alsoRight, word } = result;

  return (
    <div className="flex flex-col items-start gap-5">
      <div ref={focusOnMount} tabIndex={-1} className="flex flex-col gap-1 outline-none">
        <h2 className={`text-xl font-semibold ${isCorrect ? '' : 'text-error'}`}>
          {isCorrect ? `✓ ${de.words.right}` : `✗ ${de.words.wrong}`}
        </h2>
        {!isCorrect && (
          <>
            <p>
              {de.words.yourAnswer} {answer}
            </p>
            <p>
              {de.words.rightAnswer}{' '}
              {question.kind === 'SATZ' ? (
                <strong>{result.expected}</strong>
              ) : (
                <NounText noun={word.noun} />
              )}
            </p>
            <p className="text-ink-muted">{comesBack}</p>
          </>
        )}
        {alsoRight && <AlsoRight noun={alsoRight} expected={word.noun} />}
        {result.isSmallLetter && <p>{de.words.smallLetter}</p>}
      </div>
      <WordDetails word={word} onReported={onReported} />
      <button type="button" onClick={onContinue} className={actionClassName}>
        {de.words.next}
      </button>
    </div>
  );
}

function AlsoRight({ noun, expected }: { noun: Noun; expected: Noun }) {
  return (
    <>
      <p>
        {de.words.alsoRight} <NounText noun={noun} />
        {noun.plural && `, die ${noun.plural}`}
      </p>
      <p>
        {de.words.expected} <NounText noun={expected} />
      </p>
    </>
  );
}
