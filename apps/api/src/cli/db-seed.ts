import { readEnvOrExit } from '../config/read-env-or-exit.js';
import { DatabaseService } from '../core/database.service.js';
import { parseCsv } from '../lexicon/domain/parse-csv.js';
import { readNouns } from '../lexicon/domain/read-nouns.js';
import { LexiconRepository } from '../lexicon/lexicon.repository.js';
import { downloadNouns, NOUN_SOURCE, NounSourceError } from '../lexicon/noun-source.js';

const database = new DatabaseService(readEnvOrExit().DATABASE_URL);
try {
  console.log('Downloading the dictionary data (20 MB) ...');
  const nouns = readNouns(parseCsv(await downloadNouns()));
  const added = await new LexiconRepository(database).addNouns(nouns, NOUN_SOURCE);
  const verified = nouns.filter(({ status }) => status === 'VERIFIED').length;
  console.log(`Nouns: ${String(nouns.length)}, verified: ${String(verified)}.`);
  console.log(`New in the database: ${String(added)}.`);
} catch (error) {
  if (!(error instanceof NounSourceError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await database.$disconnect();
}
