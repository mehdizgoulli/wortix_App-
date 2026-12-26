# Architecture

## Overview

```
Browser ──HTTPS──> Caddy ──┬── /      ──> web (Next.js)
                           └── /api/* ──> api (NestJS) ──> Postgres
                                                      └──> OpenAI API
```

A modular monolith. Web and API share one origin, so cookies stay strict and no CORS is needed. Only Caddy is reachable from the internet.

## API modules

| Module                 | Responsibility                          |
| ---------------------- | --------------------------------------- |
| `auth`                 | Login, sessions, TOTP                   |
| `lexicon`              | Verified words: gender, plural          |
| `vocabulary`           | Learner's words, cards, daily new words |
| `review`               | FSRS scheduling, due queue              |
| `grammar`              | Curriculum, topic status, mastery       |
| `exercises`            | Generate, validate, serve and grade     |
| `writing`              | Themes, submissions, marking, review    |
| `reading`, `listening` | Texts, questions, audio                 |
| `mistakes`             | Error log and practice from errors      |
| `planning`             | Daily session                           |
| `dashboard`            | Read-only statistics                    |
| `ai`                   | The only place that talks to OpenAI     |

`core` holds the database connection and the environment. Every module can use it.

Modules use each other only through exported services, never through another module's tables.

Inside a module:

```
writing/
  writing.module.ts
  writing.controller.ts     HTTP only
  writing.service.ts        use cases and transactions
  writing.repository.ts     Prisma only
  domain/                   pure functions and types, no framework
```

## Data model (starting point)

All ids are UUIDs, all times are `timestamptz` in UTC. Learner tables have `userId`.

- `User`: email, passwordHash, totpSecretEncrypted, totpLastUsedStep, settings
- `RecoveryCode`: codeHash. Using a code deletes the row.
- `LoginThrottle`: key, attempts, lastAttemptAt, blockedUntil
- `Session`: tokenHash, createdAt, lastSeenAt. Logging out deletes the row, so it ends at once.
- `LexiconEntry`: lemma, partOfSpeech, gender, plurals, source, status. A verified noun without gender exists only in the plural (_die Leute_), one without plurals has none (_das Obst_). Unclear dictionary rows are `UNVERIFIED`.
- `Word`: what the learner sees about a lexicon entry: definition, example with a gap, phrase, topic, level, other accepted nouns, female form. It comes from `apps/api/content/nouns.json`. The import stops if an article or plural there is not in the lexicon.
- `UserWord`: wordId, step (what is asked next), startedAt
- `WordReport`: wordId, reportedAt. While the row exists, the word is not taught. `pnpm words:check` deletes it.
- `Card`: wordId, type (`ARTIKEL`, `BEDEUTUNG`), FSRS state, dueAt (always midnight in Berlin)
- `ReviewLog`: cardId, isCorrect, durationMs, reviewedAt (append-only, the app user has no right to change it)
- `GrammarTopic`: slug, level, order, title, prerequisites, bookChapter
- `TopicProgress`: topicId, status, statistics
- `Exercise`: topicId, type, payload (JSONB), solution (JSONB), status, contentHash
- `Attempt`: exerciseId, answer, isCorrect, answeredAt (append-only)
- `WritingTask`: level, theme, instructions
- `Submission`: taskId, state, originalText, revisedText, scores
- `Mistake`: source, category, quote, correction, explanation, topicId
- `StudyText`: level, body, audioKey, questions
- `DailyPlan`: date, minutes, items
- `AiCall`: purpose, model, promptVersion, tokens, costMicros, status (no essay text)

Indexes from day one: `Card(userId, dueAt)`, `Attempt(userId, answeredAt)`, `Mistake(userId, category, createdAt)`, unique `LexiconEntry(lemma, partOfSpeech, gender, plurals)`. Gender and plurals are part of that key because of words like _der See / die See_ and _die Bank, Bänke / die Bank, Banken_.

## Learning a word

```
SEHEN → ARTIKEL → BEDEUTUNG → SATZ → FERTIG
```

- The API grades. A question never contains its own answer, and the article question also leaves out plural, example and phrase.
- A step is repeated until the answer is right. Only the first answer to `ARTIKEL` and `BEDEUTUNG` creates a card and decides when it comes back.
- Right is `Good` and wrong is `Again` for FSRS. After a mistake the card always comes back the next day.
- 12 new words per day, 6 when 40 reviews are waiting, none from 80 on.

## Writing flow

```
DRAFT → SUBMITTED → MARKED → REVISED → REVIEWED
             └→ FAILED (retry keeps the text)
```

- AI work runs as a job. The request returns `202`, and the web app polls the state.
- While the state is `MARKED`, the response has only quote, position, category and hint. Solutions stay on the server. An integration test protects this.
- Language models count characters badly. AI returns the exact `quote` and its `occurrence`. The server finds the position and drops marks whose quote is not in the text.

## Exercise flow

```
AI creates → schema check → lexicon check → second AI call solves it without the answer → READY
                     any failure → REJECTED
```

- Exercises are saved and reused. The app keeps a small stock per topic, so the learner never waits.
- Choice, gap and word-order exercises are graded by code. AI grades only free text.

## Mastery

A pure domain function. `Sicher` = at least 85% correct in the last 20 attempts, on 3 or more different days. `Schwach` = below 60% in the last 10. All limits are constants in one file.

## Lexicon data

Seed nouns from the `german-nouns` dataset, compiled from Wiktionary (CC BY-SA 4.0). It is credited on the `Quellen` page and in `NOTICE.md`, and the derived data keeps the same licence. `pnpm db:seed` downloads a fixed commit and checks its hash, so the file is not in the repo. CEFR level and topic do not come with it. They are estimated.

## Errors

RFC 9457 problem details with a stable `code`. The web app maps each code to a German message. Internal details are never sent.
