---
name: security-check
description: Security checklist for Wortix. Use for any change to login, sessions, endpoints, user input, AI calls, file or audio handling, secrets, dependencies or infrastructure, and before every merge.
---

# Security check

Go through the parts that the change touches. Report each finding with file, risk (high, medium, low), how it could be used and the fix. High-risk findings block the merge and any deploy. The app must not go online before the login sprint is finished. Do not claim that something is safe if it was not checked.

## Login and sessions
- [ ] No sign-up endpoint. The owner is created only by the server command.
- [ ] Argon2id with at least OWASP's recommended parameters. Minimum 12 characters, checked against known leaked passwords.
- [ ] TOTP second factor. Its secret is encrypted in the database. Recovery codes are hashed and work once. A TOTP code cannot be used twice.
- [ ] Session token: at least 256 random bits, only its SHA-256 hash is stored.
- [ ] Cookie: `__Host-` prefix, `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`.
- [ ] New session id at login. Idle limit and absolute limit. Logout deletes it on the server.
- [ ] No tokens in `localStorage`, URLs or logs.
- [ ] Login is rate limited by IP and by account, with growing delays. Same message and similar timing for all failures.

## Requests
- [ ] Global auth guard. Every `@Public()` has a reason.
- [ ] Writing requests check `Origin` against the allowed origin (CSRF), in addition to `SameSite`.
- [ ] Zod validates body, params and query, with a length limit on every string and array.
- [ ] Body size limit. Rate limits, with a stricter one on AI endpoints.
- [ ] Data is loaded with `userId`. No mass assignment.
- [ ] No outgoing request to a URL that came from the user.

## Browser
- [ ] CSP with nonces, no `unsafe-inline` or `unsafe-eval` for scripts, `frame-ancestors 'none'`.
- [ ] HSTS, `X-Content-Type-Options`, `Referrer-Policy`, strict `Permissions-Policy`.
- [ ] User and AI text is shown as text, never as HTML.

## AI
- [ ] The key exists only in the API environment. The web build does not contain it.
- [ ] Learner text is clearly separated as data. Instructions inside it are ignored.
- [ ] The model has no tools and no access to secrets or other data.
- [ ] The answer is validated with Zod and has a size limit before it is stored or shown.
- [ ] Monthly budget, daily call limit, text length limit and maximum output tokens.
- [ ] No email or name is sent to OpenAI. The page tells the learner that texts are sent there.
- [ ] Solutions are not in the response while a submission is `MARKED`.

## Data
- [ ] The app's database user cannot change the schema. Migrations use another user.
- [ ] Database connections stay on the private network.
- [ ] Backups are encrypted, and the key is stored somewhere else.
- [ ] Logs contain no essays, passwords, cookies or keys.

## Supply chain and secrets
- [ ] No secret in the diff or the git history (gitleaks).
- [ ] New dependency: needed, maintained, spelled correctly, acceptable licence.
- [ ] If a secret was ever committed: **revoke it first**, then clean up. Deleting the commit is not enough.

## Proof
Add a test for each protection you touched, above all: no session → 401, wrong origin → 403, too many logins → 429, budget reached → AI stops.
