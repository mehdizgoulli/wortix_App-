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
