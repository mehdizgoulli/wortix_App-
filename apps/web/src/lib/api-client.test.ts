import { afterEach, describe, expect, it, vi } from 'vitest';
import { postToApi } from './api-client';

const answering = (body: string, init: ResponseInit) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(body, init))),
  );

describe('postToApi', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps the code and the waiting time of a problem', async () => {
    const problem = { type: 'about:blank', title: 'Wait', status: 429, code: 'TOO_MANY_LOGINS' };
    answering(JSON.stringify(problem), { status: 429, headers: { 'retry-after': '30' } });

    await expect(postToApi('/auth/login', {})).rejects.toMatchObject({
      code: 'TOO_MANY_LOGINS',
      retryAfterSeconds: 30,
    });
  });

  it('also reports an answer that is not from the API', async () => {
    answering('<html>Bad Gateway</html>', { status: 502 });

    await expect(postToApi('/auth/logout')).rejects.toMatchObject({ code: 'UNKNOWN' });
  });
});
