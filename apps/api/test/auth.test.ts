import type { NestExpressApplication } from '@nestjs/platform-express';
import { currentUserSchema, problemDetailsSchema } from '@wortix/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { hashPassword } from '../src/auth/password-hash.js';
import { DatabaseService } from '../src/core/database.service.js';
import { createApp } from '../src/create-app.js';
import { startMigratedDatabase } from './prisma-cli.js';
import { TEST_ORIGIN, testEnv } from './test-env.js';

const EMAIL = 'lernende@example.org';
const PASSWORD = 'grüner Apfelbaum 7';
const DAY_MS = 86_400_000;

const PUBLIC_ROUTES = ['GET /health/live', 'GET /health/ready', 'POST /api/v1/auth/login'];

const routesSchema = z.array(
  z.object({
    route: z.object({ path: z.string(), methods: z.record(z.string(), z.boolean()) }).optional(),
  }),
);

describe('auth', () => {
  let container: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let app: NestExpressApplication;
  let database: DatabaseService;
  let baseUrl: string;
  let passwordHash: string;
  let logs = '';

  beforeAll(async () => {
    container = await startMigratedDatabase();
    app = await createApp(testEnv(container.appUrl), {
      logStream: { write: (line) => void (logs += line) },
    });
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
    database = app.get(DatabaseService);
    passwordHash = await hashPassword(PASSWORD);
  });

  beforeEach(async () => {
    await database.user.deleteMany();
    await database.user.create({ data: { email: EMAIL, passwordHash } });
  });

  afterAll(async () => {
    await app.close();
    await container.stop();
  });

  const send = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    fetch(baseUrl + path, {
      method,
      headers: { origin: TEST_ORIGIN, 'content-type': 'application/json', ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  const login = (credentials: object = {}, headers: Record<string, string> = {}) =>
    send('POST', '/api/v1/auth/login', headers, {
      email: EMAIL,
      password: PASSWORD,
      ...credentials,
    });

  const loginCookie = async () => {
    const cookie = (await login()).headers.getSetCookie()[0]?.split(';')[0];
    if (!cookie) throw new Error('No cookie after login');
    return cookie;
  };

  const me = (cookie: string) => send('GET', '/api/v1/auth/me', { cookie });

  const expectProblem = async (response: Response, status: number, code: string) => {
    expect(problemDetailsSchema.parse(await response.json())).toMatchObject({ status, code });
    expect(response.status).toBe(status);
  };

  it('opens a session with a strict cookie', async () => {
    const response = await login({ email: ' Lernende@Example.org ' });
    const [cookie = ''] = response.headers.getSetCookie();

    expect(response.status).toBe(204);
    expect(cookie).toMatch(/^__Host-session=[\w-]{43};/);
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/', 'Max-Age=2592000']) {
      expect(cookie).toContain(flag);
    }
    const user = await me(cookie.split(';')[0] ?? '');
    expect(currentUserSchema.strict().parse(await user.json())).toEqual({ email: EMAIL });
  });

  it('stores only a hash of the token and logs neither token nor password', async () => {
    const token = (await loginCookie()).split('=')[1] ?? '';

    const sessions = JSON.stringify(await database.session.findMany());
    expect(token).toHaveLength(43);
    expect(sessions + logs).not.toContain(token);
    expect(logs).not.toContain(PASSWORD);
  });

  it('gives the same answer for a wrong email and a wrong password', async () => {
    const wrongEmail = await login({ email: 'andere@example.org' });
    const wrongPassword = await login({ password: 'falsches Passwort' });

    expect(await wrongEmail.clone().json()).toEqual(await wrongPassword.clone().json());
    await expectProblem(wrongEmail, 401, 'LOGIN_FAILED');
    await expectProblem(wrongPassword, 401, 'LOGIN_FAILED');
    expect(wrongPassword.headers.getSetCookie()).toEqual([]);
  });

  it('protects every route except login and health', async () => {
    const express: unknown = app.getHttpAdapter().getInstance();
    const { router } = z.custom<{ router: { stack: unknown } }>().parse(express);
    const routes = routesSchema.parse(router.stack).flatMap(({ route }) => {
      const [method, ...others] = Object.keys(route?.methods ?? {});
      // Middleware is registered for all methods at once, an endpoint for exactly one.
      const isEndpoint = route && method && others.length === 0;
      return isEndpoint ? [{ method: method.toUpperCase(), path: route.path }] : [];
    });
    const nameOf = (route: { method: string; path: string }) => `${route.method} ${route.path}`;
    const closed = routes.filter((route) => !PUBLIC_ROUTES.includes(nameOf(route)));

    expect(routes.map(nameOf)).toEqual(expect.arrayContaining(PUBLIC_ROUTES));
    expect(closed.map(nameOf)).toContain('GET /api/v1/auth/me');
    for (const { method, path } of closed) {
      await expectProblem(await send(method, path, {}), 401, 'UNAUTHENTICATED');
    }
  });

  it.each([
    ['an unknown token', '__Host-session=unknown'],
    ['an empty token', '__Host-session='],
    ['a cookie without the prefix', 'session=unknown'],
  ])('refuses %s', async (_case, cookie) => {
    await expectProblem(await me(cookie), 401, 'UNAUTHENTICATED');
  });

  it.each([
    ['7 days without use', { lastSeenAt: new Date(Date.now() - 7 * DAY_MS) }],
    ['30 days in total', { createdAt: new Date(Date.now() - 30 * DAY_MS) }],
  ])('ends a session after %s', async (_case, times) => {
    const cookie = await loginCookie();
    await database.session.updateMany({ data: times });

    await expectProblem(await me(cookie), 401, 'UNAUTHENTICATED');
    expect(await database.session.count()).toBe(0);
  });

  it('keeps a session alive while it is used', async () => {
    const cookie = await loginCookie();
    const sixDaysAgo = new Date(Date.now() - 6 * DAY_MS);
    await database.session.updateMany({ data: { lastSeenAt: sixDaysAgo } });

    expect((await me(cookie)).status).toBe(200);

    const session = await database.session.findFirstOrThrow();
    expect(Date.now() - session.lastSeenAt.getTime()).toBeLessThan(60_000);
  });

  it('ends only this session on logout, at once', async () => {
    const [here, elsewhere] = [await loginCookie(), await loginCookie()];

    const response = await send('POST', '/api/v1/auth/logout', { cookie: here });

    expect(response.status).toBe(204);
    expect(response.headers.getSetCookie()[0]).toMatch(
      /^__Host-session=;.*Expires=Thu, 01 Jan 1970/,
    );
    await expectProblem(await me(here), 401, 'UNAUTHENTICATED');
    expect((await me(elsewhere)).status).toBe(200);
  });

  it('ends every session on "log out everywhere", at once', async () => {
    const [here, elsewhere] = [await loginCookie(), await loginCookie()];

    await send('POST', '/api/v1/auth/logout-all', { cookie: here });

    await expectProblem(await me(here), 401, 'UNAUTHENTICATED');
    await expectProblem(await me(elsewhere), 401, 'UNAUTHENTICATED');
  });

  it.each(['https://evil.example', 'null', `${TEST_ORIGIN}.evil.example`, 'http://localhost:3001'])(
    'refuses a writing request from origin %s',
    async (origin) => {
      const cookie = await loginCookie();

      await expectProblem(await login({}, { origin }), 403, 'WRONG_ORIGIN');
      const logout = await send('POST', '/api/v1/auth/logout', { cookie, origin });
      await expectProblem(logout, 403, 'WRONG_ORIGIN');
      expect((await me(cookie)).status).toBe(200);
    },
  );

  it('refuses a writing request without an origin', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/logout`, { method: 'POST' });

    await expectProblem(response, 403, 'WRONG_ORIGIN');
  });

  it.each([
    ['a missing password', { password: undefined }],
    ['a very long password', { password: 'a'.repeat(513) }],
    ['an unknown field', { isAdmin: true }],
  ])('refuses %s', async (_case, credentials) => {
    await expectProblem(await login(credentials), 422, 'VALIDATION_FAILED');
  });
});
