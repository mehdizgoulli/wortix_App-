import type { Env } from '../src/config/env.js';

export const TEST_ORIGIN = 'http://localhost:3000';

export const TEST_ENCRYPTION_KEY = Buffer.alloc(32, 'test').toString('base64');

export const testEnv = (databaseUrl: string): Env => ({
  NODE_ENV: 'test',
  APP_ORIGIN: TEST_ORIGIN,
  API_HOST: '127.0.0.1',
  API_PORT: 4000,
  DATABASE_URL: databaseUrl,
  ENCRYPTION_KEY: TEST_ENCRYPTION_KEY,
});
