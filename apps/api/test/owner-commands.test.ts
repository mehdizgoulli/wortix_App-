import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LeakCheckUnavailableError } from '../src/auth/leaked-passwords.js';
import { OwnerRepository } from '../src/auth/owner.repository.js';
import { verifyPassword } from '../src/auth/password-hash.js';
import { hashRecoveryCode } from '../src/auth/recovery-codes.js';
import { decryptTotpSecret } from '../src/auth/totp-secret.js';
import { createOwner } from '../src/cli/create-owner.js';
import { resetOwner } from '../src/cli/reset-owner.js';
import { CancelledError } from '../src/cli/terminal.js';
import { DatabaseService } from '../src/core/database.service.js';
import { fakeTerminal, readRecoveryCodes, readTotpSecret, typeAppCode } from './fake-terminal.js';
import { startMigratedDatabase } from './prisma-cli.js';
import { TEST_ENCRYPTION_KEY } from './test-env.js';

const EMAIL = 'lernende@example.org';
const PASSWORD = 'grüner Apfelbaum 7';
const NEW_PASSWORD = 'gelber Birnbaum 8';

const optionsWith = (isLeaked: (password: string) => Promise<boolean>) => ({
  encryptionKey: TEST_ENCRYPTION_KEY,
  isLeaked,
});
const options = optionsWith(() => Promise.resolve(false));
const offline = optionsWith(() => Promise.reject(new LeakCheckUnavailableError()));

describe('owner commands', () => {
  let container: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let database: DatabaseService;
  let owners: OwnerRepository;

  beforeAll(async () => {
    container = await startMigratedDatabase();
    database = new DatabaseService(container.appUrl);
    owners = new OwnerRepository(database);
  });

  beforeEach(() => database.user.deleteMany());

  afterAll(async () => {
    await database.$disconnect();
    await container.stop();
  });

  const findOwner = () =>
    database.user.findFirstOrThrow({ include: { recoveryCodes: true, sessions: true } });

  const createDefaultOwner = async () => {
    const terminal = fakeTerminal(EMAIL, PASSWORD, PASSWORD, typeAppCode, 'yes');
    await createOwner(owners, terminal, options);
    return terminal;
  };

  describe('owner:create', () => {
    it('saves only hashes and an encrypted TOTP secret', async () => {
      const { shown } = await createDefaultOwner();

      const owner = await findOwner();
      const secret = readTotpSecret(shown);
      const codes = readRecoveryCodes(shown);
      expect(owner.email).toBe(EMAIL);
      expect(await verifyPassword(PASSWORD, owner.passwordHash)).toBe(true);
      expect(decryptTotpSecret(owner.totpSecretEncrypted ?? '', TEST_ENCRYPTION_KEY)).toEqual(
        secret,
      );
      expect(owner.recoveryCodes.map((row) => row.codeHash).sort()).toEqual(
        codes.map(hashRecoveryCode).sort(),
      );
      const saved = JSON.stringify(owner);
      for (const plain of [PASSWORD, secret.toString('base64'), ...codes]) {
        expect(saved).not.toContain(plain);
      }
      expect(shown).not.toContain(PASSWORD);
    });

    it('numbers the questions', async () => {
      const { shown } = await createDefaultOwner();

      expect(shown.match(/^Step .*$/gm)).toEqual([
        'Step 1 of 5. Email: ',
        'Step 2 of 5. New password (nothing is shown): ',
        'Step 3 of 5. Same password again: ',
        'Step 4 of 5. Code from the app: ',
        'Step 5 of 5. Did you save them? Type "yes" to continue: ',
      ]);
    });

    it('refuses a second owner and names the reset command', async () => {
      await createDefaultOwner();

      await expect(createOwner(owners, fakeTerminal(), options)).rejects.toThrow('owner:reset');
      expect(await database.user.count()).toBe(1);
    });

    it('asks again after every wrong answer', async () => {
      const leaked = 'password password';
      const terminal = fakeTerminal(
        ...['no email', ` ${EMAIL.toUpperCase()} `],
        ...['short', PASSWORD, 'something else', leaked, leaked, PASSWORD, PASSWORD],
        ...['no code', typeAppCode, 'yes'],
      );

      const isLeaked = (password: string) => Promise.resolve(password === leaked);
      await createOwner(owners, terminal, optionsWith(isLeaked));

      expect(terminal.shown).toMatch(
        /not a valid email[^]*Too short[^]*different[^]*leaked[^]*Wrong code/,
      );
      expect((await findOwner()).email).toBe(EMAIL);
    });

    it.each(['no', ' NO '])('cancels on "%s" when the leak check is offline', async (answer) => {
      const terminal = fakeTerminal(EMAIL, PASSWORD, PASSWORD, answer);

      await expect(createOwner(owners, terminal, offline)).rejects.toThrow(CancelledError);
      expect(terminal.shown).toContain('NOT checked');
      expect(await database.user.count()).toBe(0);
    });

    it('accepts yes in any case and asks again after an unclear answer', async () => {
      const confirmations = ['', 'y', 'YES'];
      const terminal = fakeTerminal(
        ...[EMAIL, PASSWORD, PASSWORD, ...confirmations],
        ...[typeAppCode, 'Yes'],
      );

      await createOwner(owners, terminal, offline);

      expect(terminal.shown.match(/Please type "yes" or "no"\./g)).toHaveLength(2);
      expect(await database.user.count()).toBe(1);
    });

    it('saves nothing when the recovery codes were not written down', async () => {
      const terminal = fakeTerminal(EMAIL, PASSWORD, PASSWORD, typeAppCode, 'no');

      await expect(createOwner(owners, terminal, options)).rejects.toThrow(CancelledError);
      expect(await database.user.count()).toBe(0);
    });
  });

  describe('owner:reset', () => {
    it('replaces everything needed to log in and ends sessions and login blocks', async () => {
      await createDefaultOwner();
      const before = await findOwner();
      const now = new Date();
      await database.session.create({
        data: { userId: before.id, tokenHash: 'hash', createdAt: now, lastSeenAt: now },
      });
      await database.loginThrottle.create({
        data: { key: 'account:hash', attempts: 9, lastAttemptAt: now },
      });
      const terminal = fakeTerminal('yes', NEW_PASSWORD, NEW_PASSWORD, typeAppCode, 'yes');

      await resetOwner(owners, terminal, options);

      expect(terminal.shown.match(/^Step \d of 5/gm)).toHaveLength(5);
      const after = await findOwner();
      expect(after).toMatchObject({ id: before.id, email: EMAIL, sessions: [] });
      expect(await verifyPassword(NEW_PASSWORD, after.passwordHash)).toBe(true);
      expect(await database.loginThrottle.count()).toBe(0);
      expect(after.totpSecretEncrypted).not.toBe(before.totpSecretEncrypted);
      expect(after.recoveryCodes.map((row) => row.codeHash).sort()).toEqual(
        readRecoveryCodes(terminal.shown).map(hashRecoveryCode).sort(),
      );
    });

    it.each([
      ['at the start', ['no']],
      ['at the last question', ['yes', NEW_PASSWORD, NEW_PASSWORD, typeAppCode, 'no']],
    ])('changes nothing when cancelled %s', async (_case, answers) => {
      await createDefaultOwner();
      const before = await findOwner();

      const reset = resetOwner(owners, fakeTerminal(...answers), options);

      await expect(reset).rejects.toThrow(CancelledError);
      expect(await findOwner()).toEqual(before);
    });

    it('needs an existing owner', async () => {
      await expect(resetOwner(owners, fakeTerminal(), options)).rejects.toThrow('owner:create');
    });
  });
});
