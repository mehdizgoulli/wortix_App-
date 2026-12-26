#!/bin/sh
# Replaces the local database with a backup. Usage: restore.sh [file], default is the newest backup.
. "$(dirname "$0")/common.sh"

newest_backup() {
  find "$backup_dir" -name 'wortix-*.dump' 2> /dev/null | sort | tail -n 1
}

file="${1:-$(newest_backup)}"
[ -n "$file" ] || fail "There is no backup in $backup_dir."
[ -f "$file" ] || fail "File not found: $file"

prepare_backup_dir
sql="$(mktemp "$backup_dir/restore.XXXXXX")"

# Everything runs in one transaction: if a step fails, the database stays as it was.
cat > "$sql" << 'SQL'
SET client_min_messages = warning;
DO $$
DECLARE name text;
BEGIN
  FOR name IN SELECT nspname FROM pg_namespace WHERE nspname !~ '^pg_' AND nspname <> 'information_schema'
  LOOP
    EXECUTE format('DROP SCHEMA %I CASCADE', name);
  END LOOP;
END $$;
CREATE SCHEMA public;
COMMENT ON SCHEMA public IS 'standard public schema';
SQL
in_database pg_restore --file - < "$file" >> "$sql" || fail "This is not a usable backup: $file"
# Otherwise a session that was logged out after the backup would work again.
echo 'DELETE FROM public."Session";' >> "$sql"

echo "This replaces ALL data in the local database with:"
echo "  $file"
while true; do
  printf 'Type "yes" to continue: '
  # No more input counts as "no". Otherwise this would ask forever.
  read -r answer || answer="no"
  case "$answer" in
    [Yy][Ee][Ss]) break ;;
    [Nn][Oo]) fail "Cancelled. Nothing was changed." ;;
    *) echo 'Please type "yes" or "no".' ;;
  esac
done

write_backup before-restore
echo "The current data was saved first: $target"

in_database psql --username postgres --dbname wortix --quiet --output /dev/null \
  --set ON_ERROR_STOP=1 --single-transaction < "$sql" ||
  fail "The restore failed. The database was not changed."
echo "Done. Please log in again."
echo "Is the backup older than the app? Then also run: pnpm db:migrate"
