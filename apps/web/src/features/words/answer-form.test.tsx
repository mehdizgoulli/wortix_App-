import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnswerForm } from './answer-form';

afterEach(cleanup);

describe('AnswerForm', () => {
  it('adds a special letter where the cursor is', () => {
    const onAnswer = vi.fn();
    render(<AnswerForm onAnswer={onAnswer} />);
    const field = screen.getByLabelText<HTMLInputElement>('Deine Antwort');
    fireEvent.change(field, { target: { value: 'Schlssel' } });
    field.setSelectionRange(4, 4);

    fireEvent.click(screen.getByRole('button', { name: 'ü' }));
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));

    expect(onAnswer).toHaveBeenCalledExactlyOnceWith('Schlüssel');
  });
});
