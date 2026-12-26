import { describe, expect, it } from 'vitest';
import { findEndingHint } from './ending-hint.js';

describe('findEndingHint', () => {
  it.each([
    ['Wohnung', 'die', 'ung'],
    ['Brötchen', 'das', 'chen'],
    ['Frühling', 'der', 'ling'],
    ['Woche', 'die', 'e'],
  ] as const)('explains %s with its ending', (lemma, article, ending) => {
    expect(findEndingHint(lemma, article)).toEqual({ ending, article, isException: false });
  });

  it('shows that a word with -e is an exception', () => {
    expect(findEndingHint('Name', 'der')).toEqual({
      ending: 'e',
      article: 'die',
      isException: true,
    });
  });

  it.each([
    ['Sprung', 'der'],
    ['Kuchen', 'der'],
    ['Kaffee', 'der'],
    ['Tisch', 'der'],
  ] as const)('says nothing about %s', (lemma, article) => {
    expect(findEndingHint(lemma, article)).toBeNull();
  });
});
