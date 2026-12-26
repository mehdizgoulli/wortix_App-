import { readFile } from 'node:fs/promises';
import { readEnvOrExit } from '../config/read-env-or-exit.js';
import { DatabaseService } from '../core/database.service.js';
import { parseCsv } from '../lexicon/domain/parse-csv.js';
import { readNouns } from '../lexicon/domain/read-nouns.js';
import { LexiconRepository } from '../lexicon/lexicon.repository.js';
import { downloadNouns, NOUN_SOURCE, NounSourceError } from '../lexicon/noun-source.js';
import { readWordFile } from '../lexicon/word-file.js';
import { WordContentError, WordImporter } from '../lexicon/word-importer.js';

/** Tests give a small local file, so they need no internet. */
const localFile = process.argv[2];

const database = new DatabaseService(readEnvOrExit().DATABASE_URL);
try {
  if (!localFile) console.log('Downloading the dictionary data (20 MB) ...');
  const nouns = readNouns(
    parseCsv(localFile ? await readFile(localFile, 'utf8') : await downloadNouns()),
  );
  const added = await new LexiconRepository(database).addNouns(nouns, NOUN_SOURCE);
  const verified = nouns.filter(({ status }) => status === 'VERIFIED').length;
  console.log(`Nouns: ${String(nouns.length)}, verified: ${String(verified)}.`);
  console.log(`New in the database: ${String(added)}.`);

  const words = await readWordFile();
  await new WordImporter(database).importWords(words);
  console.log(`Words to learn: ${String(words.length)}.`);
} catch (error) {
  if (!(error instanceof NounSourceError || error instanceof WordContentError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await database.$disconnect();
}
