import { z } from 'zod';

const postgresUrl = z.url({ protocol: /^postgres(ql)?$/ });

const ENCRYPTION_KEY_BYTES = 32;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  APP_ORIGIN: z.url({ protocol: /^https?$/ }),
  API_HOST: z.string().default('127.0.0.1'),
  API_PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: postgresUrl,
  ENCRYPTION_KEY: z
    .base64()
    .refine((key) => Buffer.from(key, 'base64').length === ENCRYPTION_KEY_BYTES),
});

const migrationEnvSchema = z.object({ DATABASE_MIGRATION_URL: postgresUrl });

export type Env = z.infer<typeof envSchema>;

type EnvSource = Record<string, string | undefined>;

export class InvalidEnvError extends Error {
  override name = 'InvalidEnvError';
}

export const parseEnv = (source: EnvSource): Env => parseWith(envSchema, source);

export const parseMigrationEnv = (source: EnvSource) => parseWith(migrationEnvSchema, source);

function parseWith<T>(schema: z.ZodType<T>, source: EnvSource): T {
  const result = schema.safeParse(source);
  if (result.success) return result.data;

  // Only names are listed. Values can be secrets, and this message ends up in logs.
  const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
  const problems = names.map((name) => `  - ${name}: ${source[name] ? 'invalid' : 'missing'}`);
  throw new InvalidEnvError(
    ['Environment variables need attention:', ...problems, 'See .env.example.'].join('\n'),
  );
}
