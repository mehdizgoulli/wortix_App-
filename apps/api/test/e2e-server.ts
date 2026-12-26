// Run by Playwright with plain Node, so it imports only files without decorators, as `.ts`.
import { execFileSync, spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { Client } from 'pg';
import { hashPassword } from '../src/auth/password-hash.ts';
import { hashRecoveryCode } from '../src/auth/recovery-codes.ts';
import { startMigratedDatabase } from './prisma-cli.ts';

const PASSWORD = 'grüner Apfelbaum 7';
const ACCOUNTS = [
  { email: 'lernende@example.org', codeLetters: ['A', 'B', 'E', 'F'] },
  { email: 'andere@example.org', codeLetters: ['C', 'D'] },
  { email: 'lernen@example.org', codeLetters: ['G'] },
  { email: 'wiederholen@example.org', codeLetters: ['H'] },
  { email: 'melden@example.org', codeLetters: ['I'] },
];

const database = await startMigratedDatabase();
const env = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: database.appUrl,
  ENCRYPTION_KEY: Buffer.alloc(32, 'test').toString('base64'),
};
const nounsFile = resolve(import.meta.dirname, 'fixtures/nouns.csv');
execFileSync(
  process.execPath,
  [resolve(import.meta.dirname, '../dist/cli/db-seed.js'), nounsFile],
  {
    stdio: 'inherit',
    env,
  },
);

const client = new Client({ connectionString: database.appUrl });
await client.connect();
const passwordHash = await hashPassword(PASSWORD);
for (const { email, codeLetters } of ACCOUNTS) {
  const user = await client.query<{ id: string }>(
    `INSERT INTO "User" (id, email, "passwordHash", "updatedAt")
     VALUES (uuidv7(), $1, $2, now()) RETURNING id`,
    [email, passwordHash],
  );
  for (const letter of codeLetters) {
    await client.query(
      `INSERT INTO "RecoveryCode" (id, "userId", "codeHash") VALUES (uuidv7(), $1, $2)`,
      [user.rows[0]?.id, hashRecoveryCode(letter.repeat(16))],
    );
  }
}
await client.query(
  `INSERT INTO "Card" (id, "userId", "wordId", type, stability, difficulty, reps, lapses, "lastReviewedAt", "dueAt")
   SELECT uuidv7(), "User".id, "Word".id, type, 2.3, 2.1, 1, 0, now() - interval '4 days', now() - interval '1 day'
   FROM "User", "Word", unnest(enum_range(NULL::"CardType")) AS type
   WHERE "User".email = 'wiederholen@example.org' AND "Word".phrase = 'einen Kollegen fragen'`,
);
await client.end();

const api = spawn(process.execPath, [resolve(import.meta.dirname, '../dist/main.js')], {
  stdio: 'inherit',
  env,
});

const stop = async () => {
  api.kill();
  await database.stop();
  process.exit();
};
process.once('SIGTERM', () => void stop());
process.once('SIGINT', () => void stop());
