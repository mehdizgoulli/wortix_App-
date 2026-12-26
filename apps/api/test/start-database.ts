import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

const PASSWORD = 'test-only';
const infraDir = resolve(import.meta.dirname, '../../../infra');
const initScript = resolve(infraDir, 'postgres/init-roles.sh');

/** Tests use the same Postgres as development, so an update changes both. */
function readPostgresImage(): string {
  const compose = readFileSync(resolve(infraDir, 'compose.dev.yml'), 'utf8');
  const image = /image: (postgres:\S+)/.exec(compose)?.[1];
  if (!image) throw new Error('No Postgres image in infra/compose.dev.yml');
  return image;
}

export async function startDatabase() {
  const container = await new PostgreSqlContainer(readPostgresImage())
    .withDatabase('wortix')
    // The same admin name as in development, because the backup scripts use it.
    .withUsername('postgres')
    .withEnvironment({ MIGRATOR_PASSWORD: PASSWORD, APP_PASSWORD: PASSWORD })
    .withCopyFilesToContainer([
      { source: initScript, target: '/docker-entrypoint-initdb.d/init-roles.sh' },
    ])
    .start();

  const urlFor = (user: string) =>
    `postgresql://${user}:${PASSWORD}@${container.getHost()}:${String(container.getPort())}/wortix`;

  return {
    id: container.getId(),
    appUrl: urlFor('wortix_app'),
    migratorUrl: urlFor('wortix_migrator'),
    stop: () => container.stop(),
  };
}
