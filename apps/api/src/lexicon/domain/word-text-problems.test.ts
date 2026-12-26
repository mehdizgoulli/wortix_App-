import { describe, expect, it } from 'vitest';
import { findWordTextProblems } from './word-text-problems.js';

const TERMIN = {
  lemma: 'Termin',
  definition: 'ein fester Tag und eine feste Uhrzeit, zum Beispiel beim Arzt',
  example: 'Ich habe morgen um neun [einen~ein] Termin beim Arzt.',
};

describe('findWordTextProblems', () => {
  it('accepts a good word', () => {
    expect(findWordTextProblems(TERMIN)).toEqual([]);
  });

  it.each([
    ['definition is too long', { definition: 'eins '.repeat(13) }],
    ['definition contains the word', { definition: 'ein anderes Wort für den termin' }],
    ['definition reveals the gender', { definition: 'Er steht im Kalender.' }],
    ['definition reveals the gender', { definition: 'Das steht im Kalender.' }],
    ['example needs exactly one gap', { example: 'Ich habe morgen um neun einen Termin.' }],
    ['example is too short or too long', { example: 'Ich habe [einen~ein] Termin.' }],
  ])('reports "%s"', (problem, change) => {
    expect(findWordTextProblems({ ...TERMIN, ...change })).toEqual([problem]);
  });

  it.each(['Diese Person arbeitet mit dir.', 'Dieses Papier zeigt den Preis.'])(
    'allows a broader noun as in "%s"',
    (definition) => {
      expect(findWordTextProblems({ ...TERMIN, definition })).toEqual([]);
    },
  );
});
