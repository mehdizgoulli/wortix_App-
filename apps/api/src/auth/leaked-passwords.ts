import { createHash } from 'node:crypto';

const RANGE_URL = 'https://api.pwnedpasswords.com/range/';
const PREFIX_LENGTH = 5;
const TIMEOUT_MS = 5_000;

export class LeakCheckUnavailableError extends Error {
  override name = 'LeakCheckUnavailableError';
}

/**
 * Asks Have I Been Pwned. Only the first 5 characters of the SHA-1 hash leave this computer,
 * and the service answers with every known hash that starts with them.
 */
export async function isLeakedPassword(password: string, fetchFn = fetch): Promise<boolean> {
  const hash = createHash('sha1').update(password).digest('hex').toUpperCase();
  const suffix = hash.slice(PREFIX_LENGTH);
  const lines = await fetchRange(hash.slice(0, PREFIX_LENGTH), fetchFn);

  // Padding adds made-up lines with a count of 0.
  return lines.some((line) => line.startsWith(`${suffix}:`) && !line.endsWith(':0'));
}

async function fetchRange(prefix: string, fetchFn: typeof fetch): Promise<string[]> {
  let body: string;
  try {
    const response = await fetchFn(RANGE_URL + prefix, {
      headers: { 'Add-Padding': 'true' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Status ${String(response.status)}`);
    body = await response.text();
  } catch (cause) {
    throw new LeakCheckUnavailableError('Have I Been Pwned did not answer', { cause });
  }

  // A captive portal can answer 200 with a web page. That must not count as "not leaked".
  const lines = body.trim().split(/\r?\n/);
  if (!lines.every((line) => /^[0-9A-F]{35}:\d+$/.test(line))) {
    throw new LeakCheckUnavailableError('Have I Been Pwned sent an unexpected answer');
  }
  return lines;
}
