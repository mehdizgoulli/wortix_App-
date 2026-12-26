import { describe, expect, it } from 'vitest';
import { checkNoun, checkSmallWord } from './check-answer.js';

describe('checkNoun', () => {
  it.each([
    ['Schlüssel', 'Schlüssel'],
    ['  Schlüssel ', 'Schlüssel'],
    ['Schlu\u0308ssel', 'Schlüssel'],
    ['Schluessel', 'Schlüssel'],
    ['Strasse', 'Straße'],
    ['der Schlüssel', 'Schlüssel'],
    ['Email', 'E-Mail'],
  ])('accepts %j for %s', (answer, expected) => {
    expect(checkNoun(answer, expected)).toBe('RIGHT');
  });

  it('accepts a small first letter but reports it', () => {
    expect(checkNoun('schlüssel', 'Schlüssel')).toBe('RIGHT_BUT_SMALL_LETTER');
    expect(checkNoun('die überweisung', 'Überweisung')).toBe('RIGHT_BUT_SMALL_LETTER');
  });

  it.each(['Schlussel', 'Schlüssell', 'der', ''])('refuses %j', (answer) => {
    expect(checkNoun(answer, 'Schlüssel')).toBe('WRONG');
  });
});

describe('checkSmallWord', () => {
  it('ignores spaces and capital letters', () => {
    expect(checkSmallWord(' Einen ', 'einen')).toBe('RIGHT');
    expect(checkSmallWord('meine', 'Meine')).toBe('RIGHT');
    expect(checkSmallWord('ein', 'einen')).toBe('WRONG');
  });
});
