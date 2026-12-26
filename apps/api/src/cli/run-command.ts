import { readEnvOrExit } from '../config/read-env-or-exit.js';
import type { Env } from '../config/env.js';
import { DatabaseService } from '../database/database.service.js';
import { CancelledError, openTerminal, type Terminal } from './terminal.js';

interface CommandContext {
  env: Env;
  database: DatabaseService;
  terminal: Terminal;
}

export async function runCommand(command: (context: CommandContext) => Promise<void>) {
  const env = readEnvOrExit();
  const database = new DatabaseService(env.DATABASE_URL);
  try {
    await command({ env, database, terminal: openTerminal() });
  } catch (error) {
    if (!(error instanceof CancelledError)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await database.$disconnect();
  }
}
