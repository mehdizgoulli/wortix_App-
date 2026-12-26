import { resolve } from 'node:path';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

// Keep in step with infra/compose.dev.yml.
const POSTGRES_IMAGE =
  'postgres:18-alpine@sha256:8b91ad9fee480dd9c050dd82285299bd6922db2a7cf19afb00fdb936ec561ce5';
const PASSWORD = 'test-only';
const initScript = resolve(import.meta.dirname, '../../../infra/postgres/init-roles.sh');

export async function startDatabase() {
  const container = await new PostgreSqlContainer(POSTGRES_IMAGE)
    .withDatabase('wortix')
    .withEnvironment({ MIGRATOR_PASSWORD: PASSWORD, APP_PASSWORD: PASSWORD })
    .withCopyFilesToContainer([
      { source: initScript, target: '/docker-entrypoint-initdb.d/init-roles.sh' },
    ])
    .start();

  const urlFor = (user: string) =>
    `postgresql://${user}:${PASSWORD}@${container.getHost()}:${String(container.getPort())}/wortix`;

  return {
    appUrl: urlFor('wortix_app'),
    migratorUrl: urlFor('wortix_migrator'),
    stop: () => container.stop(),
  };
}
