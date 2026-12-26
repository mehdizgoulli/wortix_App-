import type { DatabaseService } from '../core/database.service.js';

/** Everything that is needed to log in. Always replaced as a whole. */
export interface Credentials {
  passwordHash: string;
  totpSecretEncrypted: string;
  totpLastUsedStep: number;
  recoveryCodeHashes: string[];
}

export class OwnerRepository {
  constructor(private readonly database: DatabaseService) {}

  find(): Promise<{ id: string; email: string } | null> {
    return this.database.user.findFirst({ select: { id: true, email: true } });
  }

  async create(email: string, { recoveryCodeHashes, ...user }: Credentials): Promise<void> {
    await this.database.user.create({
      data: { email, ...user, recoveryCodes: { create: toRows(recoveryCodeHashes) } },
    });
  }

  /** Also ends every session, the old recovery codes and a login block. */
  async replaceCredentials(
    id: string,
    { recoveryCodeHashes, ...user }: Credentials,
  ): Promise<void> {
    const updateUser = this.database.user.update({
      where: { id },
      data: {
        ...user,
        sessions: { deleteMany: {} },
        recoveryCodes: { deleteMany: {}, create: toRows(recoveryCodeHashes) },
      },
    });
    await this.database.$transaction([updateUser, this.database.loginThrottle.deleteMany()]);
  }
}

const toRows = (hashes: string[]) => hashes.map((codeHash) => ({ codeHash }));
