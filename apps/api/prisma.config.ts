import { defineConfig } from 'prisma/config';
import { parseMigrationEnv } from './src/config/env.js';
import { loadEnvFile } from './src/config/load-env-file.js';

loadEnvFile();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    // A getter, because `prisma generate` runs in CI without any database.
    get url() {
      return parseMigrationEnv(process.env).DATABASE_MIGRATION_URL;
    },
  },
});
