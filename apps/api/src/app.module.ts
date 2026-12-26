import { Module, type DynamicModule } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import type { Env } from './config/env.js';
import { DatabaseService } from './database/database.service.js';
import { HealthController } from './health/health.controller.js';
import { HealthService } from './health/health.service.js';
import { httpLoggerOptions } from './logging/http-logger.js';

@Module({})
export class AppModule {
  static register(env: Env, logStream: DestinationStream): DynamicModule {
    return {
      module: AppModule,
      imports: [LoggerModule.forRoot({ pinoHttp: [httpLoggerOptions, logStream] })],
      controllers: [HealthController],
      providers: [
        HealthService,
        { provide: DatabaseService, useFactory: () => new DatabaseService(env.DATABASE_URL) },
      ],
    };
  }
}
