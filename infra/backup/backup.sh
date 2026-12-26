#!/bin/sh
# Saves the whole local database into one file. ENCRYPTION_KEY is not in it, see docs/OPERATIONS.md.
. "$(dirname "$0")/common.sh"

prepare_backup_dir
write_backup wortix
echo "Backup saved: $target"
echo "It does not contain ENCRYPTION_KEY. Keep that key in your password manager."
