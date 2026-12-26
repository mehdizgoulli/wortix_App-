import { OwnerRepository } from '../auth/owner.repository.js';
import { resetOwner } from './reset-owner.js';
import { runCommand } from './run-command.js';

await runCommand(({ env, database, terminal }) =>
  resetOwner(new OwnerRepository(database), terminal, { encryptionKey: env.ENCRYPTION_KEY }),
);
