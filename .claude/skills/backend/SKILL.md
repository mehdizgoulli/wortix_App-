---
name: backend
description: Senior backend rules for the Wortix NestJS API. Use when creating or changing modules, endpoints, services, Prisma schema, migrations, jobs or anything in apps/api or packages/contracts.
---

# Backend (NestJS, Prisma, Postgres)

## Layers
- **Controller:** parse input, call one service method, return the contract type. No logic, no Prisma.
- **Service:** use case, permissions, transactions.
- **Repository:** the only place with Prisma. Returns domain types, not Prisma types.
- **Domain:** pure functions. No NestJS, Prisma, OpenAI, `Date.now()` or `Math.random()`. Pass time and randomness in.

## New endpoint
1. Add request and response schemas in `packages/contracts`. Use `z.strictObject` for requests.
2. Validate body, params and query with `ZodValidationPipe`.
3. Parse responses with the schema too, so private fields cannot leak.
4. Load learner data by `id` **and** `userId`. Return 404 if it is not found.
5. Limit every list with cursor pagination and a maximum page size.
6. Use correct status codes: 201 created, 202 job started, 409 wrong state, 422 invalid content.
7. Write integration tests: success, no login, invalid input, not found, wrong state.

## Prisma and database
- Every schema change is a migration, committed and reviewed. Never use `db push` outside a local experiment.
- Enforce rules in the database as well: `NOT NULL`, unique, foreign keys, check constraints.
- Safe changes: add column → fill data → use it → remove the old one in a later release.
- Use `select` to load only what is needed. Watch for N+1 queries.
- Never call OpenAI or any network service inside a transaction.
- `$queryRaw` only with tagged templates. `$queryRawUnsafe` is forbidden.
- State changes are atomic: `updateMany` with the expected state in `where`, then check the count.

## Jobs (pg-boss)
- Jobs can run twice, so they must be safe to repeat.
- The payload holds ids only, never essay text.
- Set timeout, retry with backoff and a final failure state that the user can see.

## Errors and logs
- Throw domain errors with a stable `code`. One global filter turns them into problem details.
- Never catch an error only to ignore it.
- Structured JSON logs with request id. No essay text, tokens, cookies or passwords.

## Time
Store UTC. Calculate "today" in the learner's time zone, default `Europe/Berlin`.

## Avoid
- Services over about 300 lines or methods over about 40
- Generic `BaseService` or `utils.ts` files
- Booleans that control flow (`process(true, false)`)
- Business rules inside controllers, repositories or SQL views
