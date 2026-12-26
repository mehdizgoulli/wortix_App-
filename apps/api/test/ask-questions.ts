// Started by terminal.test.ts with plain Node, so it imports the source as `.ts`.
import { confirm, openTerminal } from '../src/cli/terminal.ts';

const terminal = openTerminal();
await terminal.ask('Email: ');
await terminal.askSecret('Password: ');
await confirm(terminal, 'Did you save them?');
terminal.print('Finished.');
