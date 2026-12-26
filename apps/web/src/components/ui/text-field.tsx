import { useId } from 'react';

interface TextFieldProps {
  label: string;
  hint?: string;
  name: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
}

export function TextField({ label, hint, ...input }: TextFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        {...input}
        id={id}
        required
        aria-describedby={hintId}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="rounded-lg border border-line bg-surface px-4 py-3"
      />
      {hint && (
        <p id={hintId} className="text-base text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
