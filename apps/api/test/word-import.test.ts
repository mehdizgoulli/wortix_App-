import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseService } from '../src/core/database.service.js';
import { parseCsv } from '../src/lexicon/domain/parse-csv.js';
import { readNouns } from '../src/lexicon/domain/read-nouns.js';
import { LexiconRepository } from '../src/lexicon/lexicon.repository.js';
import { readWordFile, type WordContent } from '../src/lexicon/word-file.js';
import { WordImporter } from '../src/lexicon/word-importer.js';
import { startMigratedDatabase } from './prisma-cli.js';

const csv = readFileSync(resolve(import.meta.dirname, 'fixtures/nouns.csv'), 'utf8');

const TISCH: WordContent = {
  noun: { article: 'der', lemma: 'Tisch', plural: 'Tische' },
  isPluralRare: false,
  accepted: [],
  emoji: '🍽️',
  definition: 'Daran sitzt ihr zusammen beim Essen.',
  example: 'Das Essen steht auf [dem~der/die/das] Tisch.',
  phrase: 'den Tisch decken',
  topic: 'ALLTAG',
  level: 'A1',
};

describe('word import', () => {
  let container: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let database: DatabaseService;
  let importer: WordImporter;

  beforeAll(async () => {
    container = await startMigratedDatabase();
    database = new DatabaseService(container.appUrl);
    importer = new WordImporter(database);
    await new LexiconRepository(database).addNouns(readNouns(parseCsv(csv)), 'test');
  });

  beforeEach(() => database.word.deleteMany());

  afterAll(async () => {
    await database.$disconnect();
    await container.stop();
  });

  it('accepts every word of the real file, also a second time', async () => {
    const words = await readWordFile();

    await importer.importWords(words);
    await importer.importWords(words);

    expect(await database.word.count({ where: { isActive: true } })).toBe(words.length);
    expect(
      await database.word.count({ where: { lexiconEntry: { status: { not: 'VERIFIED' } } } }),
    ).toBe(0);
  });

  it('updates a changed word and stops teaching a removed one', async () => {
    const milch: WordContent = {
      ...TISCH,
      noun: { article: 'die', lemma: 'Milch', plural: 'Milche' },
      definition: 'weißes Getränk von der Kuh',
    };
    await importer.importWords([TISCH, milch]);
    const before = await database.word.findFirstOrThrow({ where: { phrase: TISCH.phrase } });

    await importer.importWords([{ ...TISCH, phrase: 'am Tisch sitzen' }]);

    const words = await database.word.findMany({ orderBy: { position: 'asc' } });
    expect(words).toContainEqual({ ...before, phrase: 'am Tisch sitzen' });
    expect(words.filter(({ isActive }) => isActive)).toHaveLength(1);
    expect(words).toHaveLength(2);
  });

  it.each([
    ['a wrong article', { noun: { ...TISCH.noun, article: 'die' as const } }],
    ['a wrong plural', { noun: { ...TISCH.noun, plural: 'Tischen' } }],
    ['an unverified noun', { noun: { article: 'die' as const, lemma: 'Couch', plural: 'Couchs' } }],
    ['an unknown accepted noun', { accepted: [{ ...TISCH.noun, lemma: 'Tuch' }] }],
  ])('changes nothing when a word has %s', async (_case, change) => {
    await importer.importWords([TISCH]);

    await expect(importer.importWords([{ ...TISCH, ...change }])).rejects.toThrow(
      'not in the dictionary data',
    );
    expect(await database.word.count({ where: { isActive: true } })).toBe(1);
  });
});
