import type { DatabaseService } from '../core/database.service.js';
import { confirm, type Terminal } from './terminal.js';

/** Goes through the words with "Fehler melden". A checked word is taught again. */
export async function checkWords(database: DatabaseService, terminal: Terminal): Promise<void> {
  const reports = await database.wordReport.findMany({
    orderBy: { reportedAt: 'asc' },
    include: { word: { include: { lexiconEntry: true } } },
  });
  if (reports.length === 0) terminal.print('No reported words.');

  for (const { userId, wordId, word } of reports) {
    const { lemma, gender } = word.lexiconEntry;
    terminal.print(`\n${lemma} (${String(gender)}, plural: ${word.plural ?? 'none'})`);
    terminal.print(`  Definition: ${word.definition}`);
    terminal.print(`  Example:    ${word.example}`);
    terminal.print(`  Phrase:     ${word.phrase}`);
    if (!(await confirm(terminal, 'Is everything right? "no" keeps the word away.'))) continue;
    await database.wordReport.deleteMany({ where: { userId, wordId } });
    terminal.print('The word is taught again.');
  }
}
