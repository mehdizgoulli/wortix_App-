import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startDatabase } from './start-database.js';

// Each call starts the Prisma CLI, which takes seconds on a busy machine.
const CLI_TIMEOUT_MS = 60_000;
const apiDir = resolve(import.meta.dirname, '..');

describe('migrations', { timeout: CLI_TIMEOUT_MS }, () => {
  let database: Awaited<ReturnType<typeof startDatabase>>;

  beforeAll(async () => {
    database = await startDatabase();
  });

  afterAll(async () => {
    await database.stop();
  });

  const prisma = (...args: string[]) =>
    new Promise<{ exitCode: number; output: string }>((done) => {
      const child = execFile(
        resolve(apiDir, 'node_modules/.bin/prisma'),
        args,
        { cwd: apiDir, env: { ...process.env, DATABASE_MIGRATION_URL: database.migratorUrl } },
        (_error, stdout, stderr) => {
          done({ exitCode: child.exitCode ?? 1, output: stdout + stderr });
        },
      );
    });

  // With --exit-code, 0 means no difference and 2 means drift.
  const findDrift = () =>
    prisma(
      ...['migrate', 'diff', '--exit-code'],
      ...['--from-config-datasource', '--to-schema', 'prisma/schema.prisma'],
    );

  it('turn an empty database into exactly the Prisma schema', async () => {
    expect(await prisma('migrate', 'deploy')).toMatchObject({ exitCode: 0 });
    expect(await findDrift()).toMatchObject({ exitCode: 0 });
  });

  it('are reported as incomplete when the database differs from the schema', async () => {
    const client = new Client({ connectionString: database.migratorUrl });
    await client.connect();
    await client.query('CREATE TABLE forgotten_in_schema (id int PRIMARY KEY)');
    await client.end();

    const drift = await findDrift();

    expect(drift.exitCode).toBe(2);
    expect(drift.output).toContain('forgotten_in_schema');
  });
});
