# Sprints

Each sprint ends with something that works and is tested. From Sprint 3 on it is also deployed. Start a sprint with `/sprint <n>`. Do not start the next one while the current one has open criteria.

Roles: **BE** backend, **FE** frontend, **QA** quality, **OPS** devops, **SEC** security, **DID** German content.

| Sprint | Result                              | Status |
| ------ | ----------------------------------- | ------ |
| 0      | Repo, tooling and CI work           | done   |
| 1      | Secure login, on my computer        | done   |
| 2      | Words and articles usable every day | todo   |
| 3      | Go online                           | todo   |
| 4      | Grammar A1 and A2 with exercises    | todo   |
| 5      | Writing with correction             | todo   |
| 6      | Daily plan and dashboard            | todo   |
| 7      | Reading and listening               | todo   |
| 8      | Grammar B1 and B2, speaking         | todo   |
| 9      | C1 and C2, hardening                | todo   |

The app is useful from the end of Sprint 2. Start using it then.

**Rule: the app must not go online before Sprint 1 (login) is finished and `security-check` has no open high-risk finding.** Until Sprint 3 it runs only on the owner's computer.

---

## Sprint 0: Foundation

One branch and one pull request per story, in this order:

- [x] 1. OPS: pnpm and Turborepo monorepo with `packages/contracts` and `packages/config`, Node pinned through pnpm, git history scanned with gitleaks
- [x] 2. OPS: basic CI with install, format, lint, typecheck, unit tests and gitleaks. `main` protected as soon as it is green: pull request required, 0 approvals, also for admins.
- [x] 3. OPS: Postgres on port 5433 through Docker Compose, `.env.example`, startup fails with a clear message if a variable is missing
- [x] 4. BE: `apps/api`: NestJS app with health endpoints, Zod pipe, problem-details filter, structured logs, integration test with Testcontainers
- [x] 5. FE: `apps/web`: Next.js app with German layout, design tokens, light and dark mode
- [x] 6. QA: Playwright and axe with one real test
- [x] 7. OPS: what CI still misses: build, migration check, `pnpm audit`, Semgrep. Dependency updates automated.

Stories 3 to 6 each add their own tests to CI, and each new job becomes a required check.

- `ENCRYPTION_KEY` becomes a required variable in Sprint 1. The OpenAI variables stay optional.
- `pnpm db:seed` has nothing to seed until Sprint 2.
- The image scan with Trivy starts in Sprint 3, with the first Docker images.

**Done when:** a new clone runs with the commands in `CLAUDE.md`, and a pull request with a failing test cannot be merged.

## Sprint 1: Login

Runs only on the owner's computer.

- [x] SEC: with the first migration, the app database user loses write access to `_prisma_migrations`
- [x] BE: owner account created by a command that asks for the password. There is no sign-up endpoint.
- [x] BE: login with Argon2id, server-side sessions, logout, "log out everywhere"
- [x] BE: TOTP second factor with recovery codes
- [x] SEC: rate limit and slow-down on login, same error for wrong email and wrong password
- [x] SEC: security headers, CSP
- [x] FE: login page and protected app shell
- [x] OPS: one simple command to back up the local database and one to restore it, tested once
- [x] QA: tests for access without login, expired session, revoked session, CSRF

**Done when:** the owner can log in on their own computer, every other route except the health checks returns 401 without a session, and a local backup was restored once with all data.

## Sprint 2: Wörter und Artikel

First version: about 100 words, 12 new words per day. Topics: daily life, appointments, bank, friends, work.

One branch and one pull request per story, in this order. Stories 1 to 4 are approved. After story 4 there is a break: the owner learns with the app for a few days. The others need a new go-ahead.

- [x] 1. BE: lexicon import from the dictionary data, repeatable without duplicates, with source credit
- [x] 2. DID: about 100 nouns with level, topic, simple German definition, example and one common phrase
  - The owner approves a table of 20 finished words before the rest is written.
  - Articles and plurals come only from the dictionary data.
  - A separate reviewer agent, which has not seen how the texts were written, checks the German, the level, a second possible answer, and whether the definition fits. A word in doubt is removed.
- [x] 3. BE: FSRS review with separate cards for article and meaning, daily new words, reported words are not taught until they are checked
- [x] 4. FE: learning steps 1 to 3 and reviews
  - Colours with text, full keyboard control (1/2/3 for der/die/das)
  - The article question hides plural, example and phrase until the answer, because they can give away the gender. Then everything is shown together.
  - A second word that also fits the definition is accepted, and the expected word is always shown too.
  - Audio with the browser's German voice. Without one, the button is hidden.
  - A button `Fehler melden` on each word
- [ ] 5. BE: `ai` module with schema validation, monthly budget and cost log. SEC: AI key only on the server, budget stop tested
  - The app also starts without an OpenAI key. Then only the AI functions are off, with a clear German message.
  - The key is never read by hand, printed or logged.
- [ ] 6. BE and FE: learning step 4, an own sentence checked by AI
- [ ] 7. BE and FE: word list with search, add own word, number of new words per day
- [ ] 8. FE: speed round
- [ ] 9. DID: more words, up to the first 1,000. The next package starts with about 50 common verbs with Präsens and Perfekt, because the owner wants to speak.
- [ ] 10. BE and DID: nouns with adjective endings, such as _der Bekannte / ein Bekannter_ and _der Angestellte / ein Angestellter_. The import leaves them out until the app can teach both forms.

Each story brings its own tests. QA must cover scheduling, unverified nouns and words with two genders.

**Done when:** 12 new words can be learned, they come back on the right day, and no noun appears without a verified article.

## Sprint 3: Go online

Start only when Sprint 1 is finished and `security-check` has no open high-risk finding.

- [ ] SEC: full `security-check` before the first deploy, result written down
- [ ] OPS: Docker images, scanned with Trivy in CI
- [ ] OPS: Caddy with HTTPS and HSTS, `/api` straight to the API, real client address for the login limits, only ports 80 and 443 public
- [ ] OPS: deploy after merge with manual approval, rollback
- [ ] OPS: encrypted daily backup of the server database, one restore tested

**Done when:** the owner can log in on the live site over HTTPS, every other route returns 401 without a session, a rollback and a restore of the server backup have worked, and `security-check` has no open high-risk finding.

## Sprint 4: Grammatik A1 and A2

- [ ] DID: topics from `.claude/skills/deutsch-didaktik/references/grammatik-lehrplan.md`, with explanation and examples in simple German
- [ ] BE: exercise generation with the full check pipeline, stock per topic
- [ ] BE: grading by code, mastery function, topic status
- [ ] BE: error log fed by wrong answers
- [ ] FE: grammar map, lesson page, exercise player for at least 5 types
- [ ] FE: placement test
- [ ] QA: 50 generated exercises reviewed by hand, error rate written down

**Done when:** an A1 topic can go from `Neu` to `Sicher` only through exercises, and fewer than 2 in 50 checked exercises are wrong.

## Sprint 5: Schreiben

- [ ] BE: submission states, AI job with retry, text never lost
- [ ] BE: marking with server-side positions, solutions hidden until the learner has tried
- [ ] BE: review with rule, structure, ideas, phrases and scores
- [ ] FE: editor with autosave, marked text, self-correction, review, comparison
- [ ] BE: mistakes linked to grammar topics, exercises created from them
- [ ] QA: fixed set of 20 texts with known mistakes to measure correction quality
- [ ] SEC: prompt-injection tests in essay text

**Done when:** a text goes through the whole flow, solutions are not in any response before the attempt, and the 20-text result is recorded.

## Sprint 6: Heute and Übersicht

- [ ] BE: daily plan from available time, due reviews and weak points
- [ ] BE: dashboard queries, fast with one year of data
- [ ] FE: `Heute` as start page, dashboard as described in `PRODUCT.md`
- [ ] FE: Fehlerheft with practice button
- [ ] QA: tests for day change and time zone (Europe/Berlin, summer time)

**Done when:** opening the app shows what to do next in one click, and the dashboard loads in under 1 second with seeded data.

## Sprint 7: Lesen and Hören

- [ ] BE: texts built mostly from known words, with questions
- [ ] BE: audio through text-to-speech, stored and reused
- [ ] FE: reader with clickable words, player with speed control, dictation
- [ ] SEC: audio files served only with login
- [ ] QA: tests for dictation grading (umlauts, ß, punctuation, capital letters)

**Done when:** a new word can go from a text into the review queue, and a dictation is graded fairly.

## Sprint 8: B1, B2 and Sprechen

- [ ] DID: B1 and B2 topics and writing themes, including formal letters and opinions
- [ ] BE and FE: record, transcribe, give feedback
- [ ] SEC: microphone allowed only on that page, recordings deleted after transcription
- [ ] QA: check of B1 and B2 exercise quality, as in Sprint 4

**Done when:** a two-minute spoken answer gets useful feedback, and recordings are gone afterwards.

## Sprint 9: C1, C2 and hardening

- [ ] DID: C1 and C2 topics
- [ ] SEC: full review with the `security-check` skill against OWASP ASVS level 2
- [ ] OPS: monitoring, alerts, second restore test, runbook
- [ ] BE: export of all data as JSON
- [ ] QA: accessibility check of all pages, performance check

**Done when:** no high-risk finding is open, and the app can be restored on a new server by following the runbook.
