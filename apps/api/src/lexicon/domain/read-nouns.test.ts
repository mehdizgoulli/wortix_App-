import { describe, expect, it } from 'vitest';
import { readNouns } from './read-nouns.js';

const SINGULAR = 'nominativ singular';
const PLURAL = 'nominativ plural';

const read = (...rows: Record<string, string>[]) =>
  readNouns(rows.map((row) => new Map(Object.entries({ pos: 'Substantiv', ...row }))));

describe('readNouns', () => {
  it('reads gender and plural', () => {
    expect(read({ lemma: 'Tisch', genus: 'm', [SINGULAR]: 'Tisch', [PLURAL]: 'Tische' })).toEqual([
      { lemma: 'Tisch', gender: 'MASCULINE', plurals: ['Tische'], status: 'VERIFIED' },
    ]);
  });

  it('makes one noun per gender when they share the plural', () => {
    const joghurt = { 'genus 1': 'm', 'genus 2': 'f', 'genus 3': 'n' };

    const nouns = read({
      lemma: 'Joghurt',
      ...joghurt,
      [`${SINGULAR} 1`]: 'Joghurt',
      [PLURAL]: 'Joghurts',
    });

    expect(nouns.map(({ gender, status }) => [gender, status])).toEqual([
      ['MASCULINE', 'VERIFIED'],
      ['FEMININE', 'VERIFIED'],
      ['NEUTER', 'VERIFIED'],
    ]);
  });

  it('keeps words apart that differ only in gender or only in plural', () => {
    const nouns = read(
      { lemma: 'See', genus: 'm', [SINGULAR]: 'See', [PLURAL]: 'Seen' },
      { lemma: 'See', genus: 'f', [SINGULAR]: 'See', [PLURAL]: 'Seen' },
      { lemma: 'Bank', genus: 'f', [SINGULAR]: 'Bank', [PLURAL]: 'Bänke' },
      { lemma: 'Bank', genus: 'f', [SINGULAR]: 'Bank', [PLURAL]: 'Banken' },
    );

    expect(nouns).toHaveLength(4);
  });

  it('keeps every correct plural and drops exact repetitions', () => {
    const konto = { lemma: 'Konto', genus: 'n', [SINGULAR]: 'Konto' };
    const plurals = { [PLURAL]: 'Konten', [`${PLURAL} 2`]: 'Kontos', [`${PLURAL} 3`]: 'Konten' };

    expect(read({ ...konto, ...plurals }, { ...konto, ...plurals })).toMatchObject([
      { plurals: ['Konten', 'Kontos'] },
    ]);
  });

  it('verifies nouns without a plural and nouns with only a plural', () => {
    expect(
      read(
        { lemma: 'Obst', genus: 'n', [SINGULAR]: 'Obst' },
        { lemma: 'Leute', [PLURAL]: 'Leute' },
      ),
    ).toEqual([
      { lemma: 'Obst', gender: 'NEUTER', plurals: [], status: 'VERIFIED' },
      { lemma: 'Leute', gender: null, plurals: ['Leute'], status: 'VERIFIED' },
    ]);
  });

  it.each([
    ['the gender is missing', { [SINGULAR]: 'Wort', [PLURAL]: 'Wörter' }],
    ['the gender is unknown', { genus: 'x', [SINGULAR]: 'Wort' }],
    ['the singular is missing', { genus: 'n', [PLURAL]: 'Wörter' }],
    ['the singular is another word', { genus: 'n', [SINGULAR]: 'Worte' }],
    ['a plural is not a plain word', { genus: 'n', [SINGULAR]: 'Wort', [PLURAL]: '(die) Wörter' }],
    [
      'it is open which plural belongs to which gender',
      {
        ...{ 'genus 1': 'm', 'genus 2': 'n', [SINGULAR]: 'Wort' },
        ...{ [`${PLURAL} 1`]: 'Wörter', [`${PLURAL} 2`]: 'Worte' },
      },
    ],
  ])('does not verify a noun when %s', (_case, row) => {
    const statuses = read({ lemma: 'Wort', ...row }).map(({ status }) => status);

    expect(new Set(statuses)).toEqual(new Set(['UNVERIFIED']));
  });

  it('prefers the verified row when an unclear one says the same', () => {
    const unclear = { lemma: 'Wort', genus: 'n', [PLURAL]: 'Wörter' };
    const clear = { ...unclear, [SINGULAR]: 'Wort' };

    expect(read(unclear, clear)).toMatchObject([{ status: 'VERIFIED' }]);
    expect(read(clear, unclear)).toMatchObject([{ status: 'VERIFIED' }]);
  });

  it('leaves out names, phrases and rows without any form', () => {
    expect(
      read(
        { lemma: 'Freund', pos: 'Nachname,Substantiv', genus: 'm', [SINGULAR]: 'Freund' },
        { lemma: 'Bonner Republik', genus: 'f', [SINGULAR]: 'Bonner Republik' },
        { lemma: 'Finnisch', genus: 'n' },
      ),
    ).toEqual([]);
  });
});
