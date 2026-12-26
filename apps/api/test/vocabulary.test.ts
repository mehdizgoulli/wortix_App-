import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  answerResultSchema,
  dueReviewsSchema,
  learningResultSchema,
  nextQuestionSchema,
  problemDetailsSchema,
  todaySchema,
  type LearningTask,
} from '@wortix/contracts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSessionToken, hashSessionToken } from '../src/auth/session-token.js';
import { checkWords } from '../src/cli/check-words.js';
import { DatabaseService } from '../src/core/database.service.js';
import { createApp } from '../src/create-app.js';
import { fakeTerminal } from './fake-terminal.js';
import { loadWords } from './fixtures/load-words.js';
import { startMigratedDatabase } from './prisma-cli.js';
import { TEST_ORIGIN, testEnv } from './test-env.js';

const NOW = new Date('2026-12-26T18:00:00Z');
const UNKNOWN_ID = '019b0000-0000-7000-8000-000000000001';

describe('vocabulary and reviews', () => {
  let container: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let app: NestExpressApplication;
  let database: DatabaseService;
  let baseUrl: string;
  let cookie: string;

  beforeAll(async () => {
    container = await startMigratedDatabase();
    app = await createApp(testEnv(container.appUrl), { logStream: { write: () => undefined } });
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
    database = app.get(DatabaseService);
    await loadWords(database);
  });

  beforeEach(async () => {
    // Only the date is fake. Timers stay real, because the database connection needs them.
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    await database.user.deleteMany();
    await database.word.updateMany({ data: { isActive: true } });
    cookie = await createLearner('lernende@example.org');
  });

  afterEach(() => vi.useRealTimers());

  afterAll(async () => {
    await app.close();
    await container.stop();
  });

  /** Keeps the session alive, which would otherwise end after a week without use. */
  const travelTo = async (moment: string) => {
    const now = new Date(moment);
    vi.setSystemTime(now);
    await database.session.updateMany({ data: { lastSeenAt: now } });
  };

  const createLearner = async (email: string) => {
    const token = createSessionToken();
    const session = { tokenHash: hashSessionToken(token), createdAt: NOW, lastSeenAt: NOW };
    await database.user.create({
      data: { email, passwordHash: 'unused', sessions: { create: session } },
    });
    return `__Host-session=${token}`;
  };

  const send = (method: string, path: string, body?: unknown, as = cookie) =>
    fetch(`${baseUrl}/api/v1${path}`, {
      method,
      headers: { origin: TEST_ORIGIN, 'content-type': 'application/json', cookie: as },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  const today = async () =>
    todaySchema.parse(await (await send('GET', '/vocabulary/today')).json());
  const due = async (as = cookie) =>
    dueReviewsSchema.parse(await (await send('GET', '/reviews/due', undefined, as)).json());

  const start = async (wordId: string) =>
    nextQuestionSchema.parse(
      await (await send('POST', `/vocabulary/words/${wordId}/start`)).json(),
    );

  const post = (wordId: string, step: string, answer: string) =>
    send('POST', `/vocabulary/words/${wordId}/answers`, { step, answer, durationMs: 900 });
  const answer = async (wordId: string, step: string, text: string) =>
    learningResultSchema.parse(await (await post(wordId, step, text)).json());

  const review = (cardId: string, text: string, as = cookie) =>
    send('POST', `/reviews/${cardId}/answers`, { answer: text, durationMs: 900 }, as);

  const findWord = (lemma: string) =>
    database.word.findFirstOrThrow({ where: { lexiconEntry: { lemma } } });

  /** Learns the whole word without a mistake. */
  const learn = async (task: LearningTask) => {
    if (task.kind !== 'SEHEN') throw new Error('Not a new word');
    const { noun, id } = task.word;
    await start(id);
    await answer(id, 'ARTIKEL', noun.article);
    const { next } = await answer(id, 'BEDEUTUNG', noun.word);
    if (next?.kind !== 'SATZ') throw new Error('No sentence');
    const { example } = task.word;
    const gap = example.slice(next.before.length, example.length - next.after.length);
    return answer(id, 'SATZ', gap);
  };

  const expectProblem = async (response: Response, status: number, code: string) => {
    expect(problemDetailsSchema.parse(await response.json())).toMatchObject({ status, code });
  };

  it('offers 12 new words, each with article, and none that are easily mixed up', async () => {
    const { tasks, dueReviews } = await today();

    expect(dueReviews).toBe(0);
    expect(tasks).toHaveLength(12);
    expect(tasks.every((task) => task.kind === 'SEHEN')).toBe(true);
    const groups = (
      await database.word.findMany({ where: { id: { in: tasks.map(({ wordId }) => wordId) } } })
    ).flatMap(({ confusableGroup }) => confusableGroup ?? []);
    expect(new Set(groups).size).toBe(groups.length);
  });

  it('learns 12 words, brings all of them back on the right day and offers 12 others', async () => {
    const { tasks } = await today();
    for (const task of tasks) {
      expect(await learn(task)).toMatchObject({ isCorrect: true, next: null });
    }
    expect((await today()).tasks).toEqual([]);

    await travelTo('2026-12-28T22:59:59Z');
    expect((await due()).total).toBe(0);

    await travelTo('2026-12-28T23:00:00Z');
    const { total, reviews } = await due();
    expect(total).toBe(24);
    expect(new Set(reviews.slice(0, 12).map(({ question }) => question.wordId)).size).toBe(12);
    const next = (await today()).tasks.map(({ wordId }) => wordId);
    expect(next).toHaveLength(12);
    expect(next.filter((id) => tasks.some(({ wordId }) => wordId === id))).toEqual([]);
  });

  it('gives away neither gender nor word before the answer', async () => {
    const { id } = await findWord('Termin');

    const article = JSON.stringify(await start(id));
    expect(article).toContain('"Termin"');
    for (const secret of ['Termine', 'einen', 'der']) expect(article).not.toContain(`"${secret}"`);
    expect(article).not.toMatch(/einen Termin|vereinbaren/);

    const result = await answer(id, 'ARTIKEL', 'der');
    expect(result.word).toMatchObject({
      noun: { article: 'der', word: 'Termin', plural: 'Termine' },
      phrase: 'einen Termin vereinbaren',
    });
    expect(JSON.stringify(result.next)).not.toContain('Termin');
  });

  it('asks again after a mistake and brings the word back tomorrow', async () => {
    const { id } = await findWord('Tisch');
    await start(id);

    expect(await answer(id, 'ARTIKEL', 'die')).toMatchObject({
      isCorrect: false,
      expected: 'der',
      next: { kind: 'ARTIKEL' },
    });
    expect(await answer(id, 'ARTIKEL', 'der')).toMatchObject({ next: { kind: 'BEDEUTUNG' } });

    const card = await database.card.findFirstOrThrow({ include: { reviewLogs: true } });
    expect(card.dueAt.toISOString()).toBe('2026-12-26T23:00:00.000Z');
    expect(card.reviewLogs).toMatchObject([{ isCorrect: false }]);
  });

  it('accepts a second right word and still names the expected one', async () => {
    const { id } = await findWord('Kollege');
    await start(id);
    await answer(id, 'ARTIKEL', 'der');

    expect(await answer(id, 'BEDEUTUNG', 'Mitarbeiter')).toMatchObject({
      isCorrect: true,
      expected: 'Kollege',
      alsoRight: { article: 'der', word: 'Mitarbeiter' },
      word: { female: { article: 'die', word: 'Kollegin' } },
    });
  });

  it('refuses a step that is not next, also when the same answer is sent twice', async () => {
    const { id } = await findWord('Tisch');
    await expectProblem(await post(id, 'ARTIKEL', 'der'), 409, 'WRONG_STEP');
    await start(id);
    await expectProblem(await post(id, 'SATZ', 'dem'), 409, 'WRONG_STEP');

    const responses = await Promise.all([post(id, 'ARTIKEL', 'der'), post(id, 'ARTIKEL', 'der')]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await database.reviewLog.count()).toBe(1);
  });

  it('counts a review once and only when it is due', async () => {
    const [task] = (await today()).tasks;
    if (task) await learn(task);
    const { id: cardId } = await database.card.findFirstOrThrow({ where: { type: 'ARTIKEL' } });
    await expectProblem(await review(cardId, 'der'), 409, 'CARD_NOT_DUE');

    await travelTo('2027-01-05T10:00:00Z');
    const responses = await Promise.all([review(cardId, 'der'), review(cardId, 'der')]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    const good = responses.find(({ ok }) => ok);
    expect(answerResultSchema.parse(await good?.json()).isCorrect).toBe(true);
    expect((await due()).total).toBe(1);
  });

  it('gives fewer new words when many reviews are waiting', async () => {
    for (const task of (await today()).tasks) await learn(task);
    await travelTo('2026-12-27T10:00:00Z');
    for (const task of (await today()).tasks) await learn(task);

    // A week without learning: 48 cards are waiting.
    await travelTo('2027-01-04T10:00:00Z');

    expect(await today()).toMatchObject({ dueReviews: 48, tasks: { length: 6 } });
  });

  it('does not teach a reported word until it is checked', async () => {
    const [task] = (await today()).tasks;
    if (!task) throw new Error('No word');
    await learn(task);
    const other = await findWord('Tisch');
    await start(other.id);
    await travelTo('2027-01-05T10:00:00Z');

    for (const id of [task.wordId, other.id]) {
      expect((await send('POST', `/vocabulary/words/${id}/reports`)).status).toBe(204);
    }

    expect((await due()).total).toBe(0);
    const { tasks, dueReviews } = await today();
    expect(dueReviews).toBe(0);
    const shown = tasks.map(({ wordId }) => wordId);
    expect(shown).not.toContain(task.wordId);
    expect(shown).not.toContain(other.id);
    await expectProblem(await post(other.id, 'ARTIKEL', 'der'), 404, 'WORD_NOT_FOUND');

    await checkWords(database, fakeTerminal('yes', 'no'));

    expect((await due()).total).toBe(2);
    expect(await database.wordReport.findMany()).toMatchObject([{ wordId: other.id }]);
  });

  it('never teaches a word without a verified article or a removed word', async () => {
    const [unverified, removed] = (await today()).tasks;
    if (!unverified || !removed) throw new Error('No words');
    const { lexiconEntryId } = await database.word.findUniqueOrThrow({
      where: { id: unverified.wordId },
    });
    const setStatus = (status: 'VERIFIED' | 'UNVERIFIED') =>
      database.lexiconEntry.update({ where: { id: lexiconEntryId }, data: { status } });
    await setStatus('UNVERIFIED');
    await database.word.update({ where: { id: removed.wordId }, data: { isActive: false } });

    const shown = (await today()).tasks.map(({ wordId }) => wordId);
    const response = await send('POST', `/vocabulary/words/${unverified.wordId}/start`);
    await setStatus('VERIFIED');

    expect(shown).toHaveLength(12);
    expect(shown).not.toContain(unverified.wordId);
    expect(shown).not.toContain(removed.wordId);
    await expectProblem(response, 404, 'WORD_NOT_FOUND');
  });

  it('keeps the cards of another learner private', async () => {
    const [task] = (await today()).tasks;
    if (task) await learn(task);
    const { id: cardId } = await database.card.findFirstOrThrow();
    const other = await createLearner('andere@example.org');
    await travelTo('2027-01-05T10:00:00Z');

    expect((await due(other)).total).toBe(0);
    await expectProblem(await review(cardId, 'der', other), 409, 'CARD_NOT_DUE');
  });

  it('refuses invalid input and unknown words', async () => {
    const { id } = await findWord('Tisch');

    await expectProblem(await post(id, 'FERTIG', 'x'), 422, 'VALIDATION_FAILED');
    await expectProblem(await post(id, 'ARTIKEL', 'x'.repeat(101)), 422, 'VALIDATION_FAILED');
    await expectProblem(await post('no-uuid', 'ARTIKEL', 'der'), 422, 'VALIDATION_FAILED');
    await expectProblem(await post(UNKNOWN_ID, 'ARTIKEL', 'der'), 404, 'WORD_NOT_FOUND');
    await expectProblem(await review(UNKNOWN_ID, 'der'), 409, 'CARD_NOT_DUE');
  });

  it('does not let the app change or delete the review history', async () => {
    const [task] = (await today()).tasks;
    if (task) await learn(task);

    await expect(database.reviewLog.updateMany({ data: { isCorrect: false } })).rejects.toThrow();
    await expect(database.reviewLog.deleteMany()).rejects.toThrow();
    expect(await database.reviewLog.count()).toBe(2);
  });
});
