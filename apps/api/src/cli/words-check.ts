import { checkWords } from './check-words.js';
import { runCommand } from './run-command.js';

await runCommand(({ database, terminal }) => checkWords(database, terminal));
