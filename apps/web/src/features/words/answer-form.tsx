'use client';

import { useRef, type SubmitEvent } from 'react';
import { actionClassName } from '../../components/ui/message-page';
import { TextField } from '../../components/ui/text-field';
import { de } from '../../messages/de';

const SPECIAL_LETTERS = ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'];

export function AnswerForm({ onAnswer }: { onAnswer: (answer: string) => void }) {
  const field = useRef<HTMLInputElement>(null);

  const insert = (letter: string) => {
    const input = field.current;
    if (!input) return;
    input.setRangeText(letter, input.selectionStart ?? 0, input.selectionEnd ?? 0, 'end');
    input.focus();
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const answer = field.current?.value.trim();
    if (answer) onAnswer(answer);
  };

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col items-start gap-4">
      <div className="w-full">
        <TextField
          label={de.words.answer}
          name="answer"
          type="text"
          autoComplete="off"
          autoFocus
          inputRef={field}
        />
      </div>
      <div role="group" aria-label={de.words.umlauts} className="flex flex-wrap gap-2">
        {SPECIAL_LETTERS.map((letter) => (
          <button
            key={letter}
            type="button"
            onClick={() => {
              insert(letter);
            }}
            className="min-w-11 rounded-lg border border-line bg-surface px-3 py-2"
          >
            {letter}
          </button>
        ))}
      </div>
      <button type="submit" className={actionClassName}>
        {de.words.check}
      </button>
    </form>
  );
}
