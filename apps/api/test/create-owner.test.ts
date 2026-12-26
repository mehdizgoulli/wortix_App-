import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LeakCheckUnavailableError } from '../src/auth/leaked-passwords.js';
import { OwnerRepository } from '../src/auth/owner.repository.js';
import { verifyPassword } from '../src/auth/password-hash.js';
import { createOwner } from '../src/cli/create-owner.js';
import { CancelledError } from '../src/cli/terminal.js';
import { DatabaseService } from '../src/database/database.service.js';
import { fakeTerminal } from './fake-terminal.js';
import { startMigratedDatabase } from './prisma-cli.js';

const EMAIL = 'lernende@example.org';
const PASSWORD = 'grüner Apfelbaum 7';
const notLeaked = () => Promise.resolve(false);
const unreachable = () => Promise.reject(new LeakCheckUnavailableError());

describe('createOwner', () => {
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

  it('saves the email in small letters and only a hash of the password', async () => {
    const terminal = fakeTerminal(' Lernende@Example.org ', PASSWORD, PASSWORD);

    await createOwner(owners, terminal, notLeaked);

    const user = await database.user.findFirstOrThrow();
    expect(user.email).toBe(EMAIL);
    expect(await verifyPassword(PASSWORD, user.passwordHash)).toBe(true);
    expect(JSON.stringify(user) + terminal.shown).not.toContain(PASSWORD);
  });

  it('refuses a second owner', async () => {
    await createOwner(owners, fakeTerminal(EMAIL, PASSWORD, PASSWORD), notLeaked);

    await expect(createOwner(owners, fakeTerminal(), notLeaked)).rejects.toThrow('already');
    expect(await database.user.count()).toBe(1);
  });

  it('asks again after a bad email, a short, a different and a leaked password', async () => {
    const leaked = 'password password';
    const terminal = fakeTerminal(
      ...['no email', EMAIL],
      ...['short', PASSWORD, 'something else', leaked, leaked, PASSWORD, PASSWORD],
    );

    await createOwner(owners, terminal, (password) => Promise.resolve(password === leaked));

    expect(terminal.shown).toMatch(/not a valid email[^]*Too short[^]*different[^]*leaked/);
    const user = await database.user.findFirstOrThrow();
    expect(await verifyPassword(PASSWORD, user.passwordHash)).toBe(true);
  });

  it.each(['', 'y', 'no'])('cancels on "%s" when the leak check is offline', async (answer) => {
    const terminal = fakeTerminal(EMAIL, PASSWORD, PASSWORD, answer);

    await expect(createOwner(owners, terminal, unreachable)).rejects.toThrow(CancelledError);
    expect(terminal.shown).toContain('NOT checked');
    expect(await database.user.count()).toBe(0);
  });

  it('continues without the leak check only after a clear yes', async () => {
    await createOwner(owners, fakeTerminal(EMAIL, PASSWORD, PASSWORD, 'yes'), unreachable);

    expect(await database.user.count()).toBe(1);
  });
});
