import type { DatabaseService } from '../database/database.service.js';

export interface NewOwner {
  email: string;
  passwordHash: string;
}

export class OwnerRepository {
  constructor(private readonly database: DatabaseService) {}

  async exists(): Promise<boolean> {
    return (await this.database.user.count()) > 0;
  }

  async create(owner: NewOwner): Promise<void> {
    await this.database.user.create({ data: owner });
  }
}
