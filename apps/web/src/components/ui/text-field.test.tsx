import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TextField } from './text-field';

afterEach(cleanup);

describe('TextField', () => {
  it('stops the message of the browser', () => {
    render(<TextField label="Name" name="name" type="text" autoComplete="off" />);

    // `false` means that the default action, the browser's own message, was prevented.
    expect(fireEvent.invalid(screen.getByLabelText('Name'))).toBe(false);
  });
});
