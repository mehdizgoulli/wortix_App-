import { execFile } from 'node:child_process';
import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashRecoveryCode } from '../src/auth/recovery-codes.js';
import { DatabaseService } from '../src/core/database.service.js';
import { startMigratedDatabase } from './prisma-cli.js';
import { runInTerminal } from './pseudo-terminal.js';

const backupDir = resolve(import.meta.dirname, '../../../infra/backup');

interface Result {
  exitCode: number;
  output: string;
}

const run = (command: string, args: string[], env: NodeJS.ProcessEnv, input = '') =>
  new Promise<Result>((done) => {
    const child = execFile(
      command,
      args,
      { env: { ...process.env, ...env }, maxBuffer: 10_000_000 },
      (_error, stdout, stderr) => {
        done({ exitCode: child.exitCode ?? 1, output: stdout + stderr });
      },
    );
    child.stdin?.end(input);
  });

describe('backup and restore', () => {
  let container: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let database: DatabaseService;
  let directory: string;

  beforeAll(async () => {
    container = await startMigratedDatabase();
    database = new DatabaseService(container.appUrl);
  });

  beforeEach(async () => {
    directory = join(await mkdtemp(join(tmpdir(), 'wortix-')), 'backups');
    await database.user.deleteMany();
    const now = new Date();
    await database.user.create({
      data: {
        email: 'lernende@example.org',
        passwordHash: 'hash mit ä, ß und „Zitat“',
        totpLastUsedStep: 7,
        recoveryCodes: { create: { codeHash: hashRecoveryCode('AAAA') } },
        sessions: { create: { tokenHash: 'session', createdAt: now, lastSeenAt: now } },
      },
    });
  });

  afterAll(async () => {
    await database.$disconnect();
    await container.stop();
  });

  const runScript = (script: string, args: string[] = [], input = '') =>
    run(
      join(backupDir, script),
      args,
      { WORTIX_DB_CONTAINER: container.id, WORTIX_BACKUP_DIR: directory },
      input,
    );

  /** Structure, rights and data of the whole database as text. */
  const dump = async () => {
    const args = ['--username=postgres', '--dbname=wortix', '--restrict-key=test'];
    const command = ['exec', container.id, 'pg_dump', ...args];
    const { exitCode, output } = await run('docker', command, {});
    expect(exitCode).toBe(0);
    return output;
  };

  it('writes one file that only the owner can read', async () => {
    const result = await runScript('backup.sh');

    expect(result).toMatchObject({ exitCode: 0 });
    const files = await readdir(directory);
    expect(files).toEqual([expect.stringMatching(/^wortix-[\d-]+\.dump$/)]);
    expect((await stat(directory)).mode & 0o777).toBe(0o700);
    expect((await stat(join(directory, files[0] ?? ''))).mode & 0o777).toBe(0o600);
  });

  it('leaves no half-finished file when the database cannot be read', async () => {
    const env = { WORTIX_DB_CONTAINER: 'no-such-container', WORTIX_BACKUP_DIR: directory };

    const { exitCode } = await run(join(backupDir, 'backup.sh'), [], env);

    expect(exitCode).not.toBe(0);
    expect(await readdir(directory)).toEqual([]);
  });

  it('brings back all data, tables and rights, but no session', async () => {
    await runScript('backup.sh');
    await database.session.deleteMany();
    const expected = await dump();
    await database.user.deleteMany();
    const migrator = new Client({ connectionString: container.migratorUrl });
    await migrator.connect();
    await migrator.query('CREATE TABLE made_after_the_backup (id int PRIMARY KEY)');
    await migrator.end();

    const result = await runScript('restore.sh', [], 'yes\n');

    expect(result).toMatchObject({ exitCode: 0 });
    expect(await dump()).toBe(expected);
    expect(await database.user.count()).toBe(1);
  });

  it('saves the current data before it is replaced', async () => {
    await runScript('backup.sh');

    await runScript('restore.sh', [], 'yes\n');

    expect(await readdir(directory)).toContainEqual(expect.stringMatching(/^before-restore-/));
  });

  it('keeps the question on the screen of a real terminal', async () => {
    await runScript('backup.sh');

    const { screen } = await runInTerminal(
      `"${join(backupDir, 'restore.sh')}"`,
      [{ waitFor: 'continue: ', type: 'no\r' }],
      { WORTIX_DB_CONTAINER: container.id, WORTIX_BACKUP_DIR: directory },
    );

    expect(screen).toContain('This replaces ALL data in the local database with:');
    expect(screen).toContain('Type "yes" to continue: no\nCancelled. Nothing was changed.');
  });

  it.each(['YES\n', 'Yes\n', '\ny\n yes \n'])('restores after the answer %j', async (answer) => {
    await runScript('backup.sh');

    const result = await runScript('restore.sh', [], answer);

    expect(result).toMatchObject({ exitCode: 0 });
  });

  it('asks again after an unclear answer', async () => {
    await runScript('backup.sh');

    const { output } = await runScript('restore.sh', [], 'y\nno\n');

    expect(output.match(/Type "yes" to continue: /g)).toHaveLength(2);
    expect(output).toContain('Please type "yes" or "no".');
  });

  it('cancels on Ctrl-C and leaves no copy of the data behind', async () => {
    await runScript('backup.sh');
    const before = await dump();

    const { exitCode } = await runInTerminal(
      `"${join(backupDir, 'restore.sh')}"`,
      [{ waitFor: 'continue: ', type: '\x03' }],
      { WORTIX_DB_CONTAINER: container.id, WORTIX_BACKUP_DIR: directory },
    );

    expect(exitCode).not.toBe(0);
    expect(await dump()).toBe(before);
    expect((await readdir(directory)).filter((name) => !name.endsWith('.dump'))).toEqual([]);
  });

  it.each(['', '\n', 'no\n', 'NO\n'])('changes nothing after the answer %j', async (answer) => {
    await runScript('backup.sh');
    const before = await dump();

    const result = await runScript('restore.sh', [], answer);

    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('Nothing was changed');
    expect(await dump()).toBe(before);
  });

  it('changes nothing when the file is broken or missing', async () => {
    await runScript('backup.sh');
    const before = await dump();
    const broken = join(directory, 'broken.dump');
    await writeFile(broken, 'no backup');

    const results = [
      await runScript('restore.sh', [broken], 'yes\n'),
      await runScript('restore.sh', [join(directory, 'missing.dump')], 'yes\n'),
    ];

    expect(results.map(({ exitCode }) => exitCode)).toEqual([1, 1]);
    expect(await dump()).toBe(before);
    await rm(broken);
    expect((await readdir(directory)).filter((name) => !name.endsWith('.dump'))).toEqual([]);
  });
});
