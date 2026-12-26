# Shared by backup.sh and restore.sh.
set -eu
# New files are readable only by the owner.
umask 077

compose_file="$(dirname "$0")/../compose.dev.yml"
backup_dir="${WORTIX_BACKUP_DIR:-$HOME/wortix-backups}"
container="${WORTIX_DB_CONTAINER:-$(docker compose -f "$compose_file" ps -q postgres)}"

unfinished=""
sql=""
trap 'rm -f "$unfinished" "$sql"' EXIT
# In sh, Ctrl-C alone would skip the clean-up above and leave a copy of the data behind.
trap 'exit 130' INT TERM

fail() {
  echo "$1" >&2
  exit 1
}

[ -n "$container" ] || fail "The database is not running. Start it with: docker compose -f infra/compose.dev.yml up -d"

in_database() {
  docker exec -i "$container" "$@"
}

prepare_backup_dir() {
  mkdir -p "$backup_dir"
  chmod 700 "$backup_dir"
}

# Writes to a temporary name first, so a broken backup never looks like a good one.
write_backup() {
  target="$backup_dir/$1-$(date +%Y-%m-%d-%H%M%S).dump"
  unfinished="$target.part"
  in_database pg_dump --username postgres --dbname wortix --format custom > "$unfinished"
  in_database pg_restore --list < "$unfinished" > /dev/null
  mv "$unfinished" "$target"
}
