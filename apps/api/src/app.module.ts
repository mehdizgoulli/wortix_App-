import { Module, type DynamicModule } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import type { DestinationStream } from 'pino';
import { AuthModule } from './auth/auth.module.js';
import type { Env } from './config/env.js';
import { CoreModule } from './core/core.module.js';
import { HealthController } from './health/health.controller.js';
import { HealthService } from './health/health.service.js';
import { httpLoggerOptions } from './logging/http-logger.js';
import { VocabularyModule } from './vocabulary/vocabulary.module.js';

@Module({})
export class AppModule {
  static register(env: Env, logStream: DestinationStream): DynamicModule {
    return {
      module: AppModule,
      imports: [
        LoggerModule.forRoot({ pinoHttp: [httpLoggerOptions, logStream] }),
        CoreModule.register(env),
        AuthModule,
        VocabularyModule,
      ],
      controllers: [HealthController],
      providers: [HealthService],
    };
  }
}
