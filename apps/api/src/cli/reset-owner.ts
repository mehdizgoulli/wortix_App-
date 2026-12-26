import type { OwnerRepository } from '../auth/owner.repository.js';
import { chooseCredentials, type CredentialOptions } from './choose-credentials.js';
import { setupStep } from './setup-step.js';
import { CancelledError, confirm, type Terminal } from './terminal.js';

/** The way back in after losing the phone, the password or ENCRYPTION_KEY. */
export async function resetOwner(
  owners: OwnerRepository,
  terminal: Terminal,
  options: CredentialOptions,
): Promise<void> {
  const owner = await owners.find();
  if (!owner) throw new CancelledError('There is no owner account yet. Use: pnpm owner:create');

  terminal.print(`This gives ${owner.email} a new password, a new app key and new recovery codes.`);
  terminal.print('It also logs out every device. Your learning data stays.');
  if (!(await confirm(terminal, setupStep(1, 'Start?')))) {
    throw new CancelledError('Cancelled. Nothing was changed.');
  }

  await owners.replaceCredentials(owner.id, await chooseCredentials(terminal, options));
  terminal.print('Done. Log in with your new password and a new code from the app.');
}
