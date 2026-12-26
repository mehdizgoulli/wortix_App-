import { emailSchema } from '@wortix/contracts';
import type { OwnerRepository } from '../auth/owner.repository.js';
import { chooseCredentials, type CredentialOptions } from './choose-credentials.js';
import { setupStep } from './setup-step.js';
import { CancelledError, type Terminal } from './terminal.js';

export async function createOwner(
  owners: OwnerRepository,
  terminal: Terminal,
  options: CredentialOptions,
): Promise<void> {
  if (await owners.find()) {
    throw new CancelledError(
      'There is already an owner account. Nothing was changed.\nLost your phone or password? Use: pnpm owner:reset',
    );
  }

  const email = await askEmail(terminal);
  await owners.create(email, await chooseCredentials(terminal, options));
  terminal.print('Your account is ready.');
}

async function askEmail(terminal: Terminal): Promise<string> {
  for (;;) {
    const email = emailSchema.safeParse(await terminal.ask(setupStep(1, 'Email: ')));
    if (email.success) return email.data;
    terminal.print('This is not a valid email address.');
  }
}
