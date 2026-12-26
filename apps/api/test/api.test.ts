import { Body, Controller, Get, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { healthSchema, problemDetailsSchema } from '@wortix/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ZodValidationPipe } from '../src/common/zod-validation.pipe.js';
import { Public } from '../src/auth/http/public.decorator.js';
import { createApp } from '../src/create-app.js';
import { startDatabase } from './start-database.js';
import { TEST_ORIGIN, testEnv } from './test-env.js';

const probeSchema = z.strictObject({ name: z.string().max(20) });

@Public('Only in this test.')
@Controller('probe')
class ProbeController {
  @Post()
  echo(@Body(new ZodValidationPipe(probeSchema)) body: z.infer<typeof probeSchema>) {
    return body;
  }

  @Get('crash')
  crash(): never {
    throw new Error('internal detail');
  }
}

describe('api', () => {
  let database: Awaited<ReturnType<typeof startDatabase>>;
  let app: NestExpressApplication;
  let baseUrl: string;
  let logs = '';

  beforeAll(async () => {
    database = await startDatabase();
    app = await createApp(testEnv(database.appUrl), {
      controllers: [ProbeController],
      logStream: { write: (line) => void (logs += line) },
    });
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
    await database.stop();
  });

  const post = (body: string) =>
    fetch(`${baseUrl}/api/v1/probe`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: TEST_ORIGIN },
      body,
    });

  const expectProblem = async (response: Response, status: number, code: string) => {
    expect(response.headers.get('content-type')).toContain('application/problem+json');
    expect(problemDetailsSchema.parse(await response.json())).toMatchObject({ status, code });
    expect(response.status).toBe(status);
  };

  it.each(['live', 'ready'])('reports health/%s as ok', async (check) => {
    const response = await fetch(`${baseUrl}/health/${check}`);

    expect(response.status).toBe(200);
    expect(healthSchema.parse(await response.json())).toEqual({ status: 'ok' });
  });

  it.each(['/health/live', '/api/v1/auth/me', '/api/v1/unknown'])(
    'sends security headers with %s',
    async (path) => {
      const { headers } = await fetch(baseUrl + path);

      expect(Object.fromEntries(headers)).toMatchObject({
        'cache-control': 'no-store',
        'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
        'x-content-type-options': 'nosniff',
      });
      expect(headers.has('x-powered-by')).toBe(false);
    },
  );

  it('does not serve health under the public prefix', async () => {
    await expectProblem(await fetch(`${baseUrl}/api/v1/health/live`), 404, 'NOT_FOUND');
  });

  it('passes valid input to the controller', async () => {
    const response = await post('{"name":"Lampe"}');

    expect(await response.json()).toEqual({ name: 'Lampe' });
  });

  it.each([
    ['a wrong type', '{"name":1}'],
    ['an unknown field', '{"name":"a","isAdmin":true}'],
  ])('rejects %s', async (_case, body) => {
    await expectProblem(await post(body), 422, 'VALIDATION_FAILED');
  });

  it('rejects broken JSON', async () => {
    await expectProblem(await post('{'), 400, 'BAD_REQUEST');
  });

  it('rejects a body over the size limit', async () => {
    await expectProblem(await post(`{"name":"${'a'.repeat(200_000)}"}`), 413, 'PAYLOAD_TOO_LARGE');
  });

  it('hides internal details of a crash and logs them', async () => {
    const response = await fetch(`${baseUrl}/api/v1/probe/crash`);
    const body = await response.clone().text();

    await expectProblem(response, 500, 'INTERNAL_ERROR');
    expect(body).not.toContain('internal detail');
    expect(logs).toContain('internal detail');
  });

  it('logs the request without headers, query or body', async () => {
    const response = await fetch(`${baseUrl}/api/v1/probe?token=query-secret`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: TEST_ORIGIN,
        cookie: 'session=cookie-secret',
        authorization: 'Bearer header-secret',
      },
      body: '{"name":"body-secret"}',
    });
    const requestId = response.headers.get('x-request-id');

    await expect.poll(() => logs).toContain(requestId);
    expect(logs).not.toMatch(/(query|cookie|header|body)-secret/);
  });
});

describe('api without a database', () => {
  it('stays live but is not ready', async () => {
    const app = await createApp(testEnv('postgresql://wortix_app:db-secret@127.0.0.1:1/wortix'), {
      logStream: { write: () => undefined },
    });
    await app.listen(0, '127.0.0.1');
    const baseUrl = await app.getUrl();

    const [live, ready] = await Promise.all([
      fetch(`${baseUrl}/health/live`),
      fetch(`${baseUrl}/health/ready`),
    ]);
    const body = await ready.text();
    await app.close();

    expect(live.status).toBe(200);
    expect(ready.status).toBe(503);
    expect(body).toContain('DATABASE_UNAVAILABLE');
    expect(body).not.toContain('db-secret');
  });
});
