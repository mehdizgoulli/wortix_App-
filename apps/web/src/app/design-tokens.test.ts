import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(import.meta.dirname, 'globals.css'), 'utf8');

const tokens = new Map(
  [...css.matchAll(/--color-([\w-]+): light-dark\((#\w{6}), (#\w{6})\)/g)].map(
    ([, name, light, dark]) => [name, { light, dark }],
  ),
);

const colorOf = (token: string, mode: 'light' | 'dark'): string => {
  const color = tokens.get(token)?.[mode];
  if (!color) throw new Error(`Token ${token} not found`);
  return color;
};

const luminance = (hex: string): number => {
  const channel = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
};

const contrast = (first: string, second: string): number => {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

const textTokens = ['ink', 'ink-muted', 'accent', 'error', 'der', 'die', 'das'];

describe.each(['light', 'dark'] as const)('design tokens in %s mode', (mode) => {
  it.each(textTokens)('%s is readable on page and surface (WCAG AA)', (token) => {
    const text = colorOf(token, mode);

    expect(contrast(text, colorOf('page', mode))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text, colorOf('surface', mode))).toBeGreaterThanOrEqual(4.5);
  });

  it('text on the accent colour is readable', () => {
    expect(contrast(colorOf('on-accent', mode), colorOf('accent', mode))).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it('lines around controls are visible', () => {
    expect(contrast(colorOf('line', mode), colorOf('surface', mode))).toBeGreaterThanOrEqual(3);
  });
});
