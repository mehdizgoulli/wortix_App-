---
name: sprint
description: Plan and run one Wortix sprint from docs/SPRINTS.md, story by story. Run with /sprint and the sprint number.
argument-hint: "[sprint number]"
disable-model-invocation: true
---

# Run sprint $ARGUMENTS

## 1. Prepare
1. Read `CLAUDE.md`, `docs/PRODUCT.md`, `docs/ARCHITECTURE.md` and sprint $ARGUMENTS in `docs/SPRINTS.md`.
2. Check that the previous sprint has no open criteria. If it has, stop and say which.
3. Check the current code. Trust the code over the docs and report differences.

## 2. Plan
Show a short plan and wait for approval:
- Stories in order, smallest useful first
- For each story: files, API contract, migration, tests, security points
- Open questions and risks

## 3. Build, one story at a time
1. Create a branch from `main`.
2. Contract first: Zod schema in `packages/contracts`.
3. Domain logic with unit tests.
4. API with integration tests (skill `backend`).
5. UI (skill `frontend`). German text follows `deutsch-didaktik`.
6. E2E test for the main path (skill `qa`).
7. Run `pnpm check` and the relevant tests. Fix causes, never skip or weaken a test.
8. Go through `security-check`.
9. Review your own diff as a strict senior reviewer: remove what is not needed.
10. Commit. Ask before pushing or opening a pull request.
11. Tick the story in `docs/SPRINTS.md`.

Stop after each story and report in a few lines: what works, how to try it, what is not covered.

## 4. Close
- Go through every "Done when" criterion and show the proof (test, command output or steps).
- Update the status table and any docs that changed.
- List leftovers as issues. Never hide unfinished work.
