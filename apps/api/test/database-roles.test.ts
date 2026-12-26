import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startDatabase } from './start-database.js';

describe('database roles', () => {
  let database: Awaited<ReturnType<typeof startDatabase>>;
  let app: Client;
  let migrator: Client;

  beforeAll(async () => {
    database = await startDatabase();
    app = new Client({ connectionString: database.appUrl });
    migrator = new Client({ connectionString: database.migratorUrl });
    await Promise.all([app.connect(), migrator.connect()]);
    await migrator.query('CREATE TABLE sample (id int PRIMARY KEY)');
  });

  afterAll(async () => {
    await Promise.all([app.end(), migrator.end()]);
    await database.stop();
  });

  it('lets the app user read and write data in tables made by the migrator', async () => {
    await app.query('INSERT INTO sample VALUES (1)');

    expect((await app.query('SELECT id FROM sample')).rows).toEqual([{ id: 1 }]);
  });

  it.each([
    ['create', 'CREATE TABLE other (id int)'],
    ['alter', 'ALTER TABLE sample ADD COLUMN name text'],
    ['drop', 'DROP TABLE sample'],
    ['truncate', 'TRUNCATE sample'],
  ])('does not let the app user %s a table', async (_action, statement) => {
    // 42501 is the Postgres code for insufficient privilege.
    await expect(app.query(statement)).rejects.toMatchObject({ code: '42501' });
  });
});
