import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runPrisma } from './prisma-cli.js';
import { startDatabase } from './start-database.js';

// Each call starts the Prisma CLI, which takes seconds on a busy machine.
const CLI_TIMEOUT_MS = 60_000;

describe('migrations', { timeout: CLI_TIMEOUT_MS }, () => {
  let database: Awaited<ReturnType<typeof startDatabase>>;

  beforeAll(async () => {
    database = await startDatabase();
  });

  afterAll(async () => {
    await database.stop();
  });

  const prisma = (...args: string[]) => runPrisma(database.migratorUrl, ...args);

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

  it('leave the app user without write access to the migration history', async () => {
    const client = new Client({ connectionString: database.appUrl });
    await client.connect();
    const attempts = [
      `INSERT INTO _prisma_migrations (id, checksum, migration_name) VALUES ('x', 'x', 'x')`,
      `UPDATE _prisma_migrations SET checksum = 'x'`,
      'DELETE FROM _prisma_migrations',
    ].map((statement) => client.query(statement).then(String, (error: unknown) => error));

    const results = await Promise.all(attempts);
    await client.end();

    // 42501 is the Postgres code for insufficient privilege.
    expect(results).toMatchObject([{ code: '42501' }, { code: '42501' }, { code: '42501' }]);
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
