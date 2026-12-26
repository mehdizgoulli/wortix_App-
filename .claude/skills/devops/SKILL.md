---
name: devops
description: Senior DevOps rules for Wortix. Use for Dockerfiles, Docker Compose, GitHub Actions, CI/CD pipelines, deployment, Caddy, server setup, backups, monitoring or environment variables.
---

# DevOps

## CI (every pull request)
Run in parallel where possible, under 10 minutes in total:
1. Install with `--frozen-lockfile`
2. Format, lint, typecheck
3. Unit tests, then integration tests with Postgres
4. Build
5. E2E tests against the built app
6. Security: gitleaks, `pnpm audit`, Semgrep, Trivy on the images (from Sprint 3 on)
7. Migration check: apply all migrations to an empty database and confirm there is no schema drift

## CD (after merge to `main`, from Sprint 3 on)
Never deploy before the login sprint is finished and `security-check` has no open high-risk finding.

1. Build images once, tag them with the commit SHA, push to GHCR.
2. Wait for manual approval (GitHub environment `production`).
3. Back up the database.
4. Run migrations as a separate step with the migration user.
5. Start the new version and check `/health/ready`.
6. If the check fails, go back to the previous image automatically.

Migrations must work with the previous app version, or rollback is not possible.

## GitHub Actions security
- `permissions: contents: read` at the top, more only per job.
- Pin third-party actions to a full commit SHA.
- Never use `pull_request_target` with code from the pull request.
- Never put `${{ github.event.* }}` text directly into a `run` script. Pass it through `env`.
- Keep deploy secrets in the `production` environment only.

## Docker
- Multi-stage build, small base image pinned by digest, production dependencies only.
- Run as non-root, read-only file system, `cap_drop: [ALL]`, `no-new-privileges`.
- Health check, memory limit and log rotation for each service.
- No secrets in images, build arguments or layers. Keep `.dockerignore` strict.

## Server
- Only ports 80 and 443 are public. Postgres and the API have no public port.
- SSH with keys only, no root login, firewall on, automatic security updates.
- The deploy user can do only what deployment needs.
- Caddy handles HTTPS, HSTS and compression.

## Dependencies
- Commit the lockfile. Block install scripts except for an allowed list.
- Set pnpm `minimumReleaseAge` to a few days, so freshly hijacked packages are not installed.
- Update weekly in groups. Major versions get their own pull request.

## Backups
Until Sprint 3 the database is only on the owner's computer: one command to back up, one to restore. On the server:
- Daily encrypted dump, stored on a different provider or account than the server.
- Keep 7 daily, 4 weekly and 6 monthly copies.
- Test a restore every quarter. A backup that was never restored does not count.

## Monitoring
- `/health/live` (process runs) and `/health/ready` (database reachable).
- Alerts for: site down, error rate, disk over 80%, backup missing, AI budget at 80%.

## Environment
Every variable is in `.env.example` with a comment and is validated at startup. Development, test and production use different keys.
