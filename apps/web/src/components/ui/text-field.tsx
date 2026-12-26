'use client';

import { useId, useState, type InvalidEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { de } from '../../messages/de';

interface TextFieldProps {
  label: string;
  hint?: string;
  name: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  autoFocus?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
}

const messageFor = ({ valueMissing }: ValidityState): string =>
  valueMissing ? de.field.missing : de.field.invalidEmail;

export function TextField({ label, hint, inputRef, ...input }: TextFieldProps) {
  const id = useId();
  const [error, setError] = useState<string>();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const descriptionIds = [error && errorId, hint && hintId].filter(Boolean).join(' ');

  /** The browser still checks the field, but its own message would be in the browser's language. */
  const showGermanMessage = (event: InvalidEvent<HTMLInputElement>) => {
    event.preventDefault();
    const field = event.currentTarget;
    // The text must be there before the focus moves, so a screen reader reads it with the field.
    flushSync(() => {
      setError(messageFor(field.validity));
    });
    if (field.form?.querySelector('input:invalid') === field) field.focus();
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        {...input}
        ref={inputRef}
        id={id}
        required
        onInvalid={showGermanMessage}
        onChange={() => {
          setError(undefined);
        }}
        aria-invalid={error !== undefined}
        aria-describedby={descriptionIds || undefined}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="rounded-lg border border-line bg-surface px-4 py-3 aria-invalid:border-error"
      />
      {error && (
        <p id={errorId} className="text-base font-medium text-error">
          ⚠ {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-base text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
