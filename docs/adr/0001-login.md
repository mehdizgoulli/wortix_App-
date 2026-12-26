# 1. Login built in the API, without an auth library

Date: 2026-12-26. Status: accepted.

## Context

The app has one user. It needs a password, a second factor and sessions that can be ended at once.
There is no sign-up, no password reset by email and no login through other services.

## Decision

- **Passwords:** Argon2id from `node:crypto` with 64 MiB and 3 passes, stored in the PHC format so the parameters can be raised later. New passwords are checked with Have I Been Pwned, which sees 5 characters of the SHA-1 hash. If it cannot be reached, the owner decides.
- **Sessions:** a random token in a cookie, its SHA-256 hash in Postgres. They end after 7 days without use and after 30 days at most. No JWT, because a JWT cannot be revoked at once.
- **Second factor:** TOTP from RFC 6238, written with `node:crypto`. The secret is encrypted with `ENCRYPTION_KEY`.
- **Account commands:** creating and resetting the owner happens only in the terminal, never over HTTP.

## Consequences

- No extra dependency for the most sensitive code, but we maintain it. RFC test vectors protect it.
- Whoever can run commands on the server can take over the account. That person can read the database anyway.
