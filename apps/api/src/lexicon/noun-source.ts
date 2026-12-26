import { createHash } from 'node:crypto';

/** Fixed commit, so the same command always imports the same words. */
const COMMIT = 'da71a2bc519b952b28c9b0b80971cff6efb508f6';
const SHA256 = '7b34ca76bb753fa5d3d2b683ecc987824ae874b375ac999a797074fafba2768e';
const URL = `https://raw.githubusercontent.com/gambolputty/german-nouns/${COMMIT}/german_nouns/nouns.csv`;
const TIMEOUT_MS = 120_000;

/** Saved with each word. Credit and licence are in NOTICE.md. */
export const NOUN_SOURCE = `german-nouns@${COMMIT.slice(0, 7)}`;

export class NounSourceError extends Error {
  override name = 'NounSourceError';
}

export async function downloadNouns(fetchFile: typeof fetch = fetch): Promise<string> {
  const file = await download(fetchFile);
  if (createHash('sha256').update(file).digest('hex') !== SHA256) {
    throw new NounSourceError('The dictionary data is not the expected file. Nothing was changed.');
  }
  return file.toString('utf8');
}

async function download(fetchFile: typeof fetch): Promise<Buffer> {
  try {
    const response = await fetchFile(URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Status ${String(response.status)}`);
    return Buffer.from(await response.arrayBuffer());
  } catch (cause) {
    throw new NounSourceError('The dictionary data cannot be downloaded. Are you online?', {
      cause,
    });
  }
}
