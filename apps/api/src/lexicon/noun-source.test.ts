import { describe, expect, it } from 'vitest';
import { downloadNouns, NounSourceError } from './noun-source.js';

describe('downloadNouns', () => {
  it.each([
    ['another file', () => Promise.resolve(new Response('lemma,pos\n')), 'not the expected file'],
    ['an error page', () => Promise.resolve(new Response('', { status: 404 })), 'downloaded'],
    ['no connection', () => Promise.reject(new TypeError('fetch failed')), 'downloaded'],
  ])('refuses %s', async (_case, fetchFile, message) => {
    const result = downloadNouns(fetchFile);

    await expect(result).rejects.toThrow(NounSourceError);
    await expect(result).rejects.toThrow(message);
  });
});
