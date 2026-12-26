import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { DatabaseService } from '../../src/core/database.service.js';
import { parseCsv } from '../../src/lexicon/domain/parse-csv.js';
import { readNouns } from '../../src/lexicon/domain/read-nouns.js';
import { LexiconRepository } from '../../src/lexicon/lexicon.repository.js';
import { readWordFile } from '../../src/lexicon/word-file.js';
import { WordImporter } from '../../src/lexicon/word-importer.js';

/** The real word file with the dictionary rows it needs. */
export async function loadWords(database: DatabaseService): Promise<void> {
  const csv = readFileSync(resolve(import.meta.dirname, 'nouns.csv'), 'utf8');
  await new LexiconRepository(database).addNouns(readNouns(parseCsv(csv)), 'test');
  await new WordImporter(database).importWords(await readWordFile());
}
