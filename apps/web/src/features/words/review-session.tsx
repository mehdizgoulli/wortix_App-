'use client';

import { answerResultSchema, type DueReviews } from '@wortix/contracts';
import { useState } from 'react';
import { postForResult } from '../../lib/api-client';
import { de } from '../../messages/de';
import { QuestionStep } from './question-step';
import { SessionEnd, SessionFrame } from './session-frame';

export function ReviewSession({ reviews }: { reviews: DueReviews['reviews'] }) {
  const [queue, setQueue] = useState(reviews);
  const [score, setScore] = useState({ right: 0, all: 0 });
  const [review] = queue;

  if (!review) {
    const text =
      reviews.length > 0 ? de.words.reviewDone(score.right, score.all) : de.words.reviewEmpty;
    return <SessionEnd title={de.words.reviewTitle} text={text} />;
  }

  const { cardId, question } = review;
  return (
    <SessionFrame title={de.words.reviewTitle} progress={de.words.questionsLeft(queue.length)}>
      <QuestionStep
        key={cardId}
        question={question}
        comesBack={de.words.comesBackTomorrow}
        send={(answer) => postForResult(`/reviews/${cardId}/answers`, answerResultSchema, answer)}
        onDone={({ isCorrect }) => {
          setScore(({ right, all }) => ({ right: right + (isCorrect ? 1 : 0), all: all + 1 }));
          setQueue(queue.slice(1));
        }}
        // Also the other question about this word.
        onSkip={() => {
          setQueue(queue.slice(1).filter((other) => other.question.wordId !== question.wordId));
        }}
      />
    </SessionFrame>
  );
}
