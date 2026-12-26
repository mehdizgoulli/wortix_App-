'use client';

import { learningResultSchema, type LearningTask } from '@wortix/contracts';
import { useState } from 'react';
import { postForResult } from '../../lib/api-client';
import { de } from '../../messages/de';
import { advance } from './learning-queue';
import { NewWordStep } from './new-word-step';
import { QuestionStep } from './question-step';
import { SessionEnd, SessionFrame } from './session-frame';

export function LearningSession({ tasks }: { tasks: LearningTask[] }) {
  const [{ queue, position }, setSession] = useState({ queue: tasks, position: 0 });
  const [task] = queue;

  const goOn = (next: LearningTask | null) => {
    setSession((session) => ({
      queue: advance(session.queue, next),
      position: session.position + 1,
    }));
  };

  if (!task) {
    const text = position > 0 ? de.words.learnDone : de.words.learnEmpty;
    return <SessionEnd title={de.words.learnTitle} text={text} />;
  }
  return (
    <SessionFrame title={de.words.learnTitle} progress={de.words.wordsLeft(queue.length)}>
      {task.kind === 'SEHEN' ? (
        <NewWordStep key={position} word={task.word} onDone={goOn} />
      ) : (
        <QuestionStep
          key={position}
          question={task}
          comesBack={de.words.comesBackSoon}
          send={(answer) =>
            postForResult(`/vocabulary/words/${task.wordId}/answers`, learningResultSchema, {
              step: task.kind,
              ...answer,
            })
          }
          onDone={({ next }) => {
            goOn(next);
          }}
          onSkip={() => {
            goOn(null);
          }}
        />
      )}
    </SessionFrame>
  );
}
