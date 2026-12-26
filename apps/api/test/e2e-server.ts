// Run by Playwright with plain Node, so it imports only files without decorators, as `.ts`.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { Client } from 'pg';
import { hashPassword } from '../src/auth/password-hash.ts';
import { hashRecoveryCode } from '../src/auth/recovery-codes.ts';
import { startMigratedDatabase } from './prisma-cli.ts';

const PASSWORD = 'grüner Apfelbaum 7';
const ACCOUNTS = [
  { email: 'lernende@example.org', codeLetters: ['A', 'B', 'E', 'F'] },
  { email: 'andere@example.org', codeLetters: ['C', 'D'] },
];

const database = await startMigratedDatabase();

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
await client.end();

const api = spawn(process.execPath, [resolve(import.meta.dirname, '../dist/main.js')], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'test',
    DATABASE_URL: database.appUrl,
    ENCRYPTION_KEY: Buffer.alloc(32, 'test').toString('base64'),
  },
});

const stop = async () => {
  api.kill();
  await database.stop();
  process.exit();
};
process.once('SIGTERM', () => void stop());
process.once('SIGINT', () => void stop());
