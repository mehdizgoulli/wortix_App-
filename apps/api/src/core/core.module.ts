import { Module, type DynamicModule } from '@nestjs/common';
import type { Env } from '../config/env.js';
import { DatabaseService } from './database.service.js';

/** Injection token for the validated environment. */
export const ENV = Symbol('ENV');

/** What every feature module needs. Global, so it is not imported again and again. */
@Module({})
export class CoreModule {
  static register(env: Env): DynamicModule {
    return {
      module: CoreModule,
      global: true,
      providers: [
        { provide: ENV, useValue: env },
        { provide: DatabaseService, useFactory: () => new DatabaseService(env.DATABASE_URL) },
      ],
      exports: [ENV, DatabaseService],
    };
  }
}
