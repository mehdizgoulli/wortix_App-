'use client';

import type { Question } from '@wortix/contracts';
import { de } from '../../messages/de';
import { AnswerForm } from './answer-form';
import { ArticleButtons } from './article-buttons';
import { focusOnMount } from './use-keys';

interface QuestionViewProps {
  question: Question;
  onAnswer: (answer: string) => void;
}

export function QuestionView({ question, onAnswer }: QuestionViewProps) {
  const isArticle = question.kind === 'ARTIKEL';
  return (
    <div className="flex flex-col items-start gap-5">
      <h2
        // A text field takes the focus itself.
        ref={isArticle ? focusOnMount : undefined}
        tabIndex={-1}
        className="text-xl font-medium outline-none"
      >
        {de.words.questions[question.kind]}
      </h2>
      <p>
        <span aria-hidden="true" className="text-4xl">
          {question.emoji}{' '}
        </span>
        {question.definition}
      </p>
      {isArticle && <p className="text-4xl font-semibold">{question.word}</p>}
      {question.kind === 'SATZ' && (
        <>
          <p className="text-2xl">
            {question.before}
            <span role="img" aria-label={de.words.gap}>
              ____
            </span>
            {question.after}
          </p>
          {question.hint !== null && <p>{de.words.changeForm(question.hint)}</p>}
        </>
      )}
      {isArticle ? <ArticleButtons onAnswer={onAnswer} /> : <AnswerForm onAnswer={onAnswer} />}
    </div>
  );
}
