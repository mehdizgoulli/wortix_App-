import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { startDatabase } from './start-database.js';

const apiDir = resolve(import.meta.dirname, '..');

export const runPrisma = (migratorUrl: string, ...args: string[]) =>
  new Promise<{ exitCode: number; output: string }>((done) => {
    const child = execFile(
      resolve(apiDir, 'node_modules/.bin/prisma'),
      args,
      { cwd: apiDir, env: { ...process.env, DATABASE_MIGRATION_URL: migratorUrl } },
      (_error, stdout, stderr) => {
        done({ exitCode: child.exitCode ?? 1, output: stdout + stderr });
      },
    );
  });

export async function startMigratedDatabase() {
  const database = await startDatabase();
  const { exitCode, output } = await runPrisma(database.migratorUrl, 'migrate', 'deploy');
  if (exitCode !== 0) throw new Error(output);
  return database;
}
