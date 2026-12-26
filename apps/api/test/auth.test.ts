import type { NestExpressApplication } from '@nestjs/platform-express';
import { currentUserSchema, problemDetailsSchema } from '@wortix/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { totpCode, totpStep } from '../src/auth/domain/totp.js';
import { hashPassword } from '../src/auth/password-hash.js';
import { hashRecoveryCode } from '../src/auth/recovery-codes.js';
import { createTotpSecret, encryptTotpSecret } from '../src/auth/totp-secret.js';
import { DatabaseService } from '../src/core/database.service.js';
import { createApp } from '../src/create-app.js';
import { startMigratedDatabase } from './prisma-cli.js';
import { TEST_ENCRYPTION_KEY, TEST_ORIGIN, testEnv } from './test-env.js';

const EMAIL = 'lernende@example.org';
const PASSWORD = 'grüner Apfelbaum 7';
const RECOVERY_CODE = 'ABCD-EFGH-IJKL-MNOP';
const TOTP_SECRET = createTotpSecret();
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
    await database.loginThrottle.deleteMany();
    await database.user.deleteMany();
    await database.user.create({
      data: {
        email: EMAIL,
        passwordHash,
        totpSecretEncrypted: encryptTotpSecret(TOTP_SECRET, TEST_ENCRYPTION_KEY),
        recoveryCodes: { create: { codeHash: hashRecoveryCode(RECOVERY_CODE) } },
      },
    });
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

  const appCode = (stepOffset = 0) => totpCode(TOTP_SECRET, totpStep(new Date()) + stepOffset);

  const login = (credentials: object = {}, headers: Record<string, string> = {}) =>
    send('POST', '/api/v1/auth/login', headers, {
      email: EMAIL,
      password: PASSWORD,
      code: appCode(),
      ...credentials,
    });

  /** Forgets the used code first, so one test can log in twice within 30 seconds. */
  const loginCookie = async () => {
    await database.user.updateMany({ data: { totpLastUsedStep: null } });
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

  it('gives the same answer for a wrong email, password, app code and recovery code', async () => {
    const answers = await Promise.all(
      [
        { email: 'andere@example.org' },
        { password: 'falsches Passwort' },
        { code: appCode(-5) },
        { code: 'AAAA-AAAA-AAAA-AAAA' },
      ].map(async (wrong) => {
        const response = await login(wrong);
        return {
          status: response.status,
          cookies: response.headers.getSetCookie(),
          body: await response.json(),
        };
      }),
    );

    const [first] = answers;
    expect(first).toMatchObject({ status: 401, cookies: [], body: { code: 'LOGIN_FAILED' } });
    for (const answer of answers) expect(answer).toEqual(first);
  });

  it('accepts an app code only once, also for two logins at the same moment', async () => {
    const code = appCode();

    const responses = await Promise.all([login({ code }), login({ code })]);

    expect(responses.map(({ status }) => status).sort()).toEqual([204, 401]);
    await expectProblem(await login({ code }), 401, 'LOGIN_FAILED');
  });

  it('refuses an older code after a newer one was used', async () => {
    expect((await login({ code: appCode() })).status).toBe(204);

    await expectProblem(await login({ code: appCode(-1) }), 401, 'LOGIN_FAILED');
  });

  it('accepts a recovery code only once, also for two logins at the same moment', async () => {
    const code = RECOVERY_CODE.toLowerCase();

    const responses = await Promise.all([login({ code }), login({ code })]);

    expect(responses.map(({ status }) => status).sort()).toEqual([204, 401]);
    expect(await database.recoveryCode.count()).toBe(0);
  });

  it('does not use up a code when the password is wrong', async () => {
    const code = appCode();
    await login({ password: 'falsches Passwort', code });
    await login({ password: 'falsches Passwort', code: RECOVERY_CODE });

    expect((await login({ code })).status).toBe(204);
    expect((await login({ code: RECOVERY_CODE })).status).toBe(204);
  });

  it('never lets an account without a second factor in', async () => {
    await database.user.updateMany({ data: { totpSecretEncrypted: null } });

    await expectProblem(await login(), 401, 'LOGIN_FAILED');
  });

  it('still accepts a recovery code after ENCRYPTION_KEY was changed', async () => {
    const otherKey = Buffer.alloc(32, 'other').toString('base64');
    const totpSecretEncrypted = encryptTotpSecret(TOTP_SECRET, otherKey);
    await database.user.updateMany({ data: { totpSecretEncrypted } });

    await expectProblem(await login(), 500, 'INTERNAL_ERROR');
    expect((await login({ code: RECOVERY_CODE })).status).toBe(204);
    expect(logs).toContain('Is ENCRYPTION_KEY the right one?');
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

  describe('login limits', () => {
    const wrong = { password: 'falsches Passwort' };
    const from = (address: string) => ({ 'x-forwarded-for': address });

    it('stops the sixth attempt for an account, even with the right password', async () => {
      for (let attempt = 1; attempt <= 5; attempt++) {
        const response = await login(wrong, from(`198.51.100.${String(attempt)}`));
        await expectProblem(response, 401, 'LOGIN_FAILED');
      }

      const blocked = await login({}, from('198.51.100.6'));

      expect(blocked.headers.get('retry-after')).toMatch(/^(30|29|28)$/);
      await expectProblem(blocked, 429, 'TOO_MANY_LOGINS');
    });

    it('treats an unknown email the same way', async () => {
      const unknown = { email: 'andere@example.org' };
      for (let attempt = 1; attempt <= 5; attempt++) await login(unknown);

      await expectProblem(await login(unknown), 429, 'TOO_MANY_LOGINS');
    });

    it('stops one address that tries many accounts, also with a faked first address', async () => {
      const attempt = (number: number) =>
        login(
          { email: `konto${String(number)}@example.org` },
          from(`203.0.113.${String(number)}, 198.51.100.1`),
        );
      const first = await Promise.all(Array.from({ length: 20 }, (_, index) => attempt(index)));
      expect(new Set(first.map(({ status }) => status))).toEqual(new Set([401]));

      await expectProblem(await attempt(21), 429, 'TOO_MANY_LOGINS');
      expect((await login({}, from('198.51.100.2'))).status).toBe(204);
    });

    it('does not let attempts at the same moment slip through', async () => {
      const responses = await Promise.all(Array.from({ length: 12 }, () => login(wrong)));

      const statuses = responses.map(({ status }) => status);
      expect(statuses.filter((status) => status === 401)).toHaveLength(5);
      expect(statuses.filter((status) => status === 429)).toHaveLength(7);
    });

    it('opens again after the wait and then waits longer', async () => {
      for (let attempt = 1; attempt <= 5; attempt++) await login(wrong);
      await database.loginThrottle.updateMany({ data: { blockedUntil: new Date() } });

      await expectProblem(await login(wrong), 401, 'LOGIN_FAILED');
      const blocked = await login(wrong);

      expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(30);
      expect(blocked.status).toBe(429);
    });

    it('forgets the failures after a login', async () => {
      for (let attempt = 1; attempt <= 4; attempt++) await login(wrong);

      expect((await login()).status).toBe(204);
      expect(await database.loginThrottle.count()).toBe(0);
    });

    it('does not end a session that is already open', async () => {
      const cookie = await loginCookie();
      for (let attempt = 1; attempt <= 6; attempt++) await login(wrong);

      expect((await me(cookie)).status).toBe(200);
    });
  });

  it.each([
    ['a missing password', { password: undefined }],
    ['a missing code', { code: undefined }],
    ['a very long password', { password: 'a'.repeat(513) }],
    ['an unknown field', { isAdmin: true }],
  ])('refuses %s', async (_case, credentials) => {
    await expectProblem(await login(credentials), 422, 'VALIDATION_FAILED');
  });
});
