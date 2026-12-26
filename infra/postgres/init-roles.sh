#!/bin/sh
# Runs once, when the database volume is empty.
set -eu

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v migrator_password="$MIGRATOR_PASSWORD" \
  -v app_password="$APP_PASSWORD" \
  -v database="$POSTGRES_DB" <<'SQL'
CREATE ROLE wortix_migrator LOGIN PASSWORD :'migrator_password';
CREATE ROLE wortix_app LOGIN PASSWORD :'app_password';

REVOKE ALL ON DATABASE :"database" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"database" TO wortix_migrator, wortix_app;

ALTER SCHEMA public OWNER TO wortix_migrator;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO wortix_app;

ALTER DEFAULT PRIVILEGES FOR ROLE wortix_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO wortix_app;
ALTER DEFAULT PRIVILEGES FOR ROLE wortix_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO wortix_app;
SQL
