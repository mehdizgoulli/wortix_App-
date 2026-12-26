import type { ModuleMetadata } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { destination, type DestinationStream } from 'pino';
import { AppModule } from './app.module.js';
import { ProblemDetailsFilter } from './common/problem-details.filter.js';
import { securityHeaders } from './common/security-headers.js';
import type { Env } from './config/env.js';

interface CreateAppOptions {
  logStream?: DestinationStream;
  /** Lets tests add controllers behind the same setup as the real app. */
  controllers?: NonNullable<ModuleMetadata['controllers']>;
}

export async function createApp(
  env: Env,
  { logStream = destination(1), controllers = [] }: CreateAppOptions = {},
): Promise<NestExpressApplication> {
  const root = AppModule.register(env, logStream);
  const app = await NestFactory.create<NestExpressApplication>(
    { ...root, controllers: [...(root.controllers ?? []), ...controllers] },
    // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- Nest types its plain options object as a class.
    { bufferLogs: true },
  );
  app.useLogger(app.get(Logger));
  app.disable('x-powered-by');
  // Only a proxy on this computer may say who the client is. Other senders cannot fake it.
  app.set('trust proxy', 'loopback');
  app.use(securityHeaders);
  app.setGlobalPrefix('api/v1', { exclude: ['health/live', 'health/ready'] });
  app.useGlobalFilters(new ProblemDetailsFilter());
  app.enableShutdownHooks();
  return app;
}
