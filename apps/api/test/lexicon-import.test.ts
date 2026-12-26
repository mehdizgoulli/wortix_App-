import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseService } from '../src/core/database.service.js';
import { parseCsv } from '../src/lexicon/domain/parse-csv.js';
import { readNouns } from '../src/lexicon/domain/read-nouns.js';
import { LexiconRepository } from '../src/lexicon/lexicon.repository.js';
import { startMigratedDatabase } from './prisma-cli.js';

// Real rows from the dictionary data. Credit and licence are in NOTICE.md.
const csv = readFileSync(resolve(import.meta.dirname, 'fixtures/nouns.csv'), 'utf8');

describe('lexicon import', () => {
  let container: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let database: DatabaseService;

  beforeAll(async () => {
    container = await startMigratedDatabase();
    database = new DatabaseService(container.appUrl);
  });

  beforeEach(() => database.lexiconEntry.deleteMany());

  afterAll(async () => {
    await database.$disconnect();
    await container.stop();
  });

  const importNouns = () =>
    new LexiconRepository(database).addNouns(readNouns(parseCsv(csv)), 'test');

  const find = async (lemma: string) => {
    const entries = await database.lexiconEntry.findMany({
      where: { lemma },
      orderBy: [{ gender: 'asc' }, { plurals: 'asc' }],
    });
    return entries.map(({ gender, plurals, status }) => [gender, plurals.join('/'), status]);
  };

  it('saves real dictionary rows with gender and plural', async () => {
    await importNouns();

    expect(await find('Tisch')).toEqual([['MASCULINE', 'Tische', 'VERIFIED']]);
    expect(await find('Obst')).toEqual([['NEUTER', '', 'VERIFIED']]);
    expect(await find('Leute')).toEqual([[null, 'Leute', 'VERIFIED']]);
    expect(await find('Bank')).toEqual([
      ['FEMININE', 'Banken', 'VERIFIED'],
      ['FEMININE', 'Bänke', 'VERIFIED'],
    ]);
    expect(await find('See')).toEqual([
      ['MASCULINE', 'Seen', 'VERIFIED'],
      ['FEMININE', 'Seen', 'VERIFIED'],
    ]);
    expect(await find('Joghurt')).toHaveLength(3);
    expect((await find('Couch')).map(([, , status]) => status)).toEqual([
      'UNVERIFIED',
      'UNVERIFIED',
    ]);
  });

  it('adds nothing the second time', async () => {
    const first = await importNouns();
    const before = await database.lexiconEntry.findMany({ orderBy: { id: 'asc' } });

    expect(first).toBe(before.length);
    expect(await importNouns()).toBe(0);
    expect(await database.lexiconEntry.findMany({ orderBy: { id: 'asc' } })).toEqual(before);
  });

  it('cannot save a verified noun with neither gender nor plural', async () => {
    const noun = { lemma: 'Ding', partOfSpeech: 'NOUN', source: 'test' } as const;

    await expect(
      database.lexiconEntry.create({ data: { ...noun, plurals: [], status: 'VERIFIED' } }),
    ).rejects.toThrow('LexiconEntry_verified_noun_has_gender_or_plural');
  });
});
