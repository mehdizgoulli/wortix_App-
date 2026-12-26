import { z } from 'zod';
import type { isLeakedPassword } from '../auth/leaked-passwords.js';
import type { OwnerRepository } from '../auth/owner.repository.js';
import { hashPassword } from '../auth/password-hash.js';
import { choosePassword } from './choose-password.js';
import { CancelledError, type Terminal } from './terminal.js';

const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export async function createOwner(
  owners: OwnerRepository,
  terminal: Terminal,
  isLeaked?: typeof isLeakedPassword,
): Promise<void> {
  if (await owners.exists()) {
    throw new CancelledError('There is already an owner account. Nothing was changed.');
  }

  const email = await askEmail(terminal);
  const password = await choosePassword(terminal, isLeaked);
  await owners.create({ email, passwordHash: await hashPassword(password) });
  terminal.print('Your account is ready.');
}

async function askEmail(terminal: Terminal): Promise<string> {
  for (;;) {
    const email = emailSchema.safeParse(await terminal.ask('Email: '));
    if (email.success) return email.data;
    terminal.print('This is not a valid email address.');
  }
}
