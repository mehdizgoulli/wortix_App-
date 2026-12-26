---
name: qa
description: Senior QA rules for Wortix. Use when writing or reviewing tests, choosing what to test, fixing a bug, checking AI correction quality, or deciding whether a story is done.
---

# QA

## Which test
| Test | For | Tool |
|---|---|---|
| Unit | Domain logic: grading, mastery, scheduling, positions | Vitest |
| Integration | Endpoint + real Postgres | Vitest, Testcontainers |
| E2E | A few complete user paths | Playwright |
| AI quality | Correction and exercise quality | Fixed data sets, run by hand or nightly |

Do not mock the database. Mock only OpenAI, time and randomness. CI never calls the real OpenAI API.

## Rules
- Test behaviour, not implementation. Name it like a sentence: `keeps solutions hidden while the submission is MARKED`.
- One reason to fail per test. Arrange, act, assert.
- Build data with factories. Tests do not depend on order.
- No `sleep`. Wait for a state.
- A flaky test is a bug: fix it or remove it the same day.
- For every bug: first a failing test, then the fix.
- Coverage goal: 90% of lines in `domain/`. Elsewhere, coverage is a hint, not a goal.
- Playwright uses `getByRole` and `getByLabel`. That also checks accessibility. Add axe checks per page.

## Cases that are easy to miss
- **German text:** ä/ö/ü/ß, `ae` typed instead of `ä`, combined Unicode forms (normalise to NFC), „German quotes“, capital letters of nouns
- **Nouns:** two genders (*der/die See*), no plural (*die Milch*), only plural (*die Leute*), more than one correct plural
- **Answers:** more than one correct solution, extra spaces, word order variants
- **Time:** midnight in Berlin, summer time, a week without learning
- **Writing:** empty text, very long text, the same mistake twice, double click on send, AI timeout, invalid AI answer
- **Access:** no session, expired session, unknown id

## AI quality sets
Stored in `apps/api/test/ai-eval/`:
- 20 learner texts with a list of known mistakes. Measure mistakes found, false alarms and wrong corrections.
- 50 generated exercises per level, checked by hand.
- Run again after every change of prompt or model. Record date, model, prompt version and result. A clearly worse result blocks the change.

## Report
Say what was tested, what failed, what was not tested and which risk remains.
