# Wortix

Personal web app for learning German from A1 to C2. One user (the owner), used mostly on a computer.
It teaches words with their articles, grammar, writing, reading and listening, and shows real progress.

**Core loop:** every mistake the learner makes becomes tomorrow's exercise.

Read before working:

- `docs/PRODUCT.md`: features and learning method
- `docs/ARCHITECTURE.md`: structure, data model, key flows
- `docs/SPRINTS.md`: the plan. Work on one sprint at a time.
- `docs/OPERATIONS.md`: account, `ENCRYPTION_KEY`, backup and restore

## Product rules (never break these)

1. **German only in the UI.** Labels, instructions, errors, hints and emails are in German, in simple words that fit the learner's level. No English, French or Arabic in the UI.
2. **A noun never appears without its article and plural.** `der Tisch, -e`, never `Tisch`.
   The only exception is the article question: it hides both, and also the example and the phrase, because they can give away the gender. Right after the answer, everything is shown together.
3. **AI never decides an article alone.** Gender and plural come from the lexicon table. If a noun is missing there, mark it `UNVERIFIED` and do not teach it.
4. **Mark first, solve later.** In writing, the learner first sees where the mistakes are, tries to fix them, and only then sees solutions. The API must not send solutions early.
5. **Mastery is earned.** Status changes only through exercise results, never through a checkbox.
6. **Personal app.** There is no public sign-up and no sharing.

Code, comments, commits and docs are in English. Text the learner sees is in German.

## Stack

| Part              | Choice                                            |
| ----------------- | ------------------------------------------------- |
| Monorepo          | pnpm workspaces + Turborepo                       |
| Runtime           | Node 24 LTS (24.15 or later), pinned through pnpm |
| Language          | TypeScript 6.0, `strict`                          |
| Web               | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| API               | NestJS 12, REST under `/api/v1`, OpenAPI          |
| Database          | PostgreSQL 18, Prisma 7                           |
| Validation        | Zod 4, schemas shared in `packages/contracts`     |
| Jobs              | pg-boss (runs on Postgres, so no Redis)           |
| Spaced repetition | `ts-fsrs`                                         |
| AI                | OpenAI API, called only from the API app          |
| Tests             | Vitest, Testcontainers, Playwright                |
| Delivery          | Docker, GitHub Actions, Caddy on a VPS            |

Version limits, checked December 2026. Re-check before upgrading:

- **TypeScript stays on 6.0.x.** `typescript-eslint` 8 does not support 6.1 or later.
- **ESLint stays on 9.x.** `eslint-config-next` 16 pulls in plugins that do not support ESLint 10. ESLint 9 no longer gets updates, so move to 10 as soon as that changes.
- **`prisma` and `@prisma/client` stay on the same 7.x version.** The CLI's latest is 8 while the client's latest is 7.
- **No `nestjs-zod`.** It does not support NestJS 12. Use our own `ZodValidationPipe`.
- **Node 24 is the minimum.** `ts-fsrs` 6 requires it.

How versions are pinned:

- **Node:** `devEngines.runtime` in the root `package.json`. `pnpm install` downloads it, the lockfile holds the exact version, and pnpm scripts use it. No system upgrade is needed. Check with `pnpm exec node -v`.
- **pnpm:** `packageManager` in the root `package.json`.
- **Shared tools:** the `catalog` in `pnpm-workspace.yaml`. Packages refer to it with `catalog:`.
- **Install scripts** are blocked. Allow one only through `allowBuilds` in `pnpm-workspace.yaml`, with a reason in the PR.
- **New releases** are installed only after three days (`minimumReleaseAge`).
- **Weaker proof of origin** than earlier versions blocks a package (`trustPolicy`). Allow an exact version only after checking who published it and what changed.

## Structure

```
apps/
  web/            Next.js: UI only, no business rules, no secrets
  api/            NestJS: all business logic, database and AI access
packages/
  contracts/      Zod schemas and types shared by web and api
  config/         shared tsconfig, eslint, prettier
docs/             product, architecture, sprints, adr/
infra/            Dockerfiles, compose files, Caddyfile, backup scripts
.claude/skills/   how each role works in this repo
```

## Commands (created in Sprint 0, keep this list true)

```bash
pnpm install
cp .env.example .env    # first time only, then fill in
docker compose -f infra/compose.dev.yml up -d   # Postgres on localhost:5433
pnpm db:migrate        # apply migrations
pnpm db:seed           # lexicon, needs internet; grammar curriculum from Sprint 4
pnpm owner:create      # your account, first time only; you type the password
pnpm owner:reset       # new password and new authenticator key, e.g. after losing the phone
pnpm db:backup         # save the local database to ~/wortix-backups
pnpm db:restore        # bring back the newest backup, or the file you name
pnpm words:check       # go through the words reported with "Fehler melden"
pnpm dev               # web :3000, api :4000
pnpm check             # format, lint, typecheck, unit tests
pnpm test:integration
pnpm --filter @wortix/web exec playwright install chromium   # browser for the E2E tests, first time only
pnpm test:e2e          # starts web on :3100, API on :4100 and a database itself
```

## Code rules

- Small functions, clear names, early returns. If a name needs a comment, choose a better name.
- Comments explain _why_, not _what_.
- No `any`, no `@ts-ignore`, no non-null `!`. Parse unknown data with Zod.
- Dependencies point inward: `controller → service → domain`. Domain code imports no NestJS, Prisma or OpenAI.
- Put pure logic (grading, mastery, scheduling) in domain functions so it is easy to test.
- Do not add an abstraction until there are two real uses.
- Do not add a dependency without saying why in the PR.
- No dead code, no commented-out code, no `TODO` without an issue number.

## Security rules (short version, full list in the `security-check` skill)

- The app must not go online before the login sprint is finished and `security-check` has no open high-risk finding.
- Secrets live only in environment variables. Never commit, log or print them. Do not open `.env`.
- Every route needs a login by default. A public route needs an explicit `@Public()` and a reason.
- Validate all input with Zod. Validate AI output too, because it is untrusted input.
- Never put learner or AI text into `dangerouslySetInnerHTML`.
- Never log essay text, passwords, tokens or cookies.

## Git

- `main` is protected. Branches: `feat/s2-article-drill`, `fix/...`, `chore/...`.
- Conventional Commits: `feat(words): add article drill`.
- One pull request per story, under about 400 changed lines when possible.
- CI must be green before merge. Squash merge. Required checks: `quality`, `build`, `unit-tests`, `integration-tests`, `e2e-tests`, `code-scan`, `secret-scan`. A new CI job must be added to the `main` ruleset on GitHub.
- The repository is public. Never commit real learner texts. Test data is invented.

## Skills

| Skill              | Use it for                                                  |
| ------------------ | ----------------------------------------------------------- |
| `/sprint <n>`      | Plan and run a sprint, story by story                       |
| `backend`          | NestJS modules, Prisma, API                                 |
| `frontend`         | Next.js pages, components, design                           |
| `qa`               | Test strategy and writing tests                             |
| `devops`           | Docker, CI/CD, deploy, backups                              |
| `security-check`   | Any auth, input, AI or infra change, and before every merge |
| `ai-tutor`         | Prompts, AI output schemas, cost control                    |
| `deutsch-didaktik` | Exercises, words, grammar, German text                      |

## Definition of done

- [ ] Acceptance criteria in `docs/SPRINTS.md` are met
- [ ] Unit tests for logic, integration tests for endpoints, E2E for the main path
- [ ] `pnpm check` passes
- [ ] `security-check` done, no open high-risk finding
- [ ] UI is German only, usable by keyboard, with loading, empty and error states
- [ ] Migration is safe to run on existing data
- [ ] Docs updated if behaviour or structure changed

## How to work here

- Read the sprint and the relevant skill, then give a short plan before writing code.
- Ask if a requirement is unclear or a decision is hard to reverse. Otherwise choose the simple option and say so.
- Write an ADR in `docs/adr/` for decisions that are expensive to change.
- Say honestly what was not tested or not finished.
