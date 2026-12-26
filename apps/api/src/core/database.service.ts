import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const TIMEOUT_MS = 3_000;

@Injectable()
export class DatabaseService extends PrismaClient implements OnApplicationShutdown {
  constructor(connectionString: string) {
    super({
      adapter: new PrismaPg({
        connectionString,
        connectionTimeoutMillis: TIMEOUT_MS,
        query_timeout: TIMEOUT_MS,
      }),
    });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.$disconnect();
  }
}
