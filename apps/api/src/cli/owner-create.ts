import { OwnerRepository } from '../auth/owner.repository.js';
import { createOwner } from './create-owner.js';
import { runCommand } from './run-command.js';

await runCommand(({ env, database, terminal }) =>
  createOwner(new OwnerRepository(database), terminal, { encryptionKey: env.ENCRYPTION_KEY }),
);
