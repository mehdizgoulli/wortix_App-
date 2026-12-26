# Operations

What the owner runs in a terminal, in the project folder.

## Account

```bash
pnpm owner:create   # first time only
pnpm owner:reset    # new password, new authenticator key, new recovery codes
```

Both ask every question themselves. A password is never part of the command, so it does not end up in the shell history.

**Lost your phone?** Log in with a recovery code instead of the app code. Each one works once. Then run `pnpm owner:reset` to connect the new phone. If the recovery codes are gone too, `pnpm owner:reset` alone is enough. It ends all sessions and keeps the learning data.

**Too many wrong logins?** Wait, at most 15 minutes. `pnpm owner:reset` also removes the block.

## ENCRYPTION_KEY

It is in `.env` and protects the TOTP secret in the database. Create it once:

```bash
openssl rand -base64 32
```

**Keep a copy in your password manager.** It is not in Git.

If the key is lost or changed:

- Codes from the authenticator app stop working, because the server cannot read the TOTP secret any more.
- Password, recovery codes and learning data are not affected.
- To repair it, put a new key into `.env` and run `pnpm owner:reset`.

## Reported words

A word with „Fehler melden“ is no longer taught. To go through the reported words:

```bash
pnpm words:check
```

Answer "yes" if everything is right, and the word comes back. If something is wrong, answer "no", correct `apps/api/content/nouns.json`, run `pnpm db:seed` and then `pnpm words:check` again.

## Backup

The database must be running (`docker compose -f infra/compose.dev.yml up -d`).

```bash
pnpm db:backup                                      # save everything to ~/wortix-backups
pnpm db:restore                                     # bring back the newest backup
pnpm db:restore ~/wortix-backups/wortix-<date>.dump # bring back this one
```

- Only your user can read the folder and the files. They are **not encrypted**, so do not upload them anywhere.
- They are on the same disk as the database. Copy one to an encrypted USB stick from time to time.
- `db:restore` replaces all data. It asks first, saves the current data as `before-restore-...dump`, and changes nothing if a step fails.
- After a restore you must log in again. Recovery codes that you used after the backup work again, so run `pnpm owner:reset` if someone else may know them.
- Old files are never deleted for you.

**`ENCRYPTION_KEY` is never in a backup.** Otherwise one stolen file would be enough to make your login codes. Keep the key separately, in your password manager. If you restore a backup on a new computer without the old key, app codes do not work. Follow the steps under `ENCRYPTION_KEY` above.
