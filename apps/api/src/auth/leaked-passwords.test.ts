import { describe, expect, it, vi } from 'vitest';
import { isLeakedPassword, LeakCheckUnavailableError } from './leaked-passwords.js';

// SHA-1 of "password" is 5BAA6 1E4C9B93F3F0682250B6CF8331B7EE68FD8.
const LEAKED_SUFFIX = '1E4C9B93F3F0682250B6CF8331B7EE68FD8';
const OTHER_SUFFIX = '0'.repeat(35);

const answering = (body: string, status = 200) =>
  vi.fn<typeof fetch>(() => Promise.resolve(new Response(body, { status })));

describe('isLeakedPassword', () => {
  it('finds a password in the answer', async () => {
    const fetchFn = answering(`${OTHER_SUFFIX}:3\r\n${LEAKED_SUFFIX}:42`);

    expect(await isLeakedPassword('password', fetchFn)).toBe(true);
  });

  it.each([
    ['is not in the answer', `${OTHER_SUFFIX}:3`],
    ['is only a padding line', `${LEAKED_SUFFIX}:0`],
  ])('accepts a password that %s', async (_case, body) => {
    expect(await isLeakedPassword('password', answering(body))).toBe(false);
  });

  it('sends only the first 5 characters of the hash', async () => {
    const fetchFn = answering(`${OTHER_SUFFIX}:3`);

    await isLeakedPassword('password', fetchFn);

    expect(fetchFn.mock.calls[0]?.[0]).toBe('https://api.pwnedpasswords.com/range/5BAA6');
    expect(JSON.stringify(fetchFn.mock.calls)).not.toContain(LEAKED_SUFFIX);
  });

  it.each([
    ['is offline', vi.fn<typeof fetch>(() => Promise.reject(new TypeError('fetch failed')))],
    ['answers with an error', answering('', 503)],
    ['answers with a web page', answering('<html>Bitte anmelden</html>')],
    ['answers with nothing', answering('')],
  ])('never says "not leaked" when the service %s', async (_case, fetchFn) => {
    await expect(isLeakedPassword('password', fetchFn)).rejects.toThrow(LeakCheckUnavailableError);
  });
});
