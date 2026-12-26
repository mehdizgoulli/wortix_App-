import { describe, expect, it } from 'vitest';
import { fullSentence, parseExample } from './example.js';

describe('parseExample', () => {
  it('reads the gap and the hint', () => {
    const example = parseExample('Ich habe [einen~ein] Termin.');

    expect(example).toEqual({ before: 'Ich habe ', gap: 'einen', hint: 'ein', after: ' Termin.' });
    expect(example && fullSentence(example)).toBe('Ich habe einen Termin.');
  });

  it('reads a gap without a hint', () => {
    expect(parseExample('Ich habe [Zeit].')).toMatchObject({ gap: 'Zeit', hint: null });
  });

  it.each(['Ich habe Zeit.', 'Ich [habe] [Zeit].', 'Ich habe [Zeit.', 'Ich habe [].'])(
    'refuses %j',
    (text) => {
      expect(parseExample(text)).toBeUndefined();
    },
  );
});
