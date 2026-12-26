import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { parseTheme } from './theme';
import { ThemeSwitch } from './theme-switch';

afterEach(cleanup);

describe('ThemeSwitch', () => {
  it('shows the saved choice', () => {
    render(<ThemeSwitch initialTheme="dark" />);

    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Dunkel' }).checked).toBe(true);
  });

  it('applies a new choice at once and remembers it', () => {
    render(<ThemeSwitch initialTheme="system" />);

    fireEvent.click(screen.getByRole('radio', { name: 'Hell' }));

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.cookie).toContain('theme=light');
  });
});

describe('parseTheme', () => {
  it.each([undefined, '', 'pink', '"><script>'])('falls back to system for %j', (value) => {
    expect(parseTheme(value)).toBe('system');
  });
});
