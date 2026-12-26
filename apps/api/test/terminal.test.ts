import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runInTerminal } from './pseudo-terminal.js';

const script = resolve(import.meta.dirname, 'ask-questions.ts');

describe('questions in a real terminal', () => {
  it('stay on the screen, and only the secret answer is hidden', async () => {
    const { exitCode, screen } = await runInTerminal(`"${process.execPath}" "${script}"`, [
      { waitFor: 'Email: ', type: 'a@example.org\r' },
      { waitFor: 'Password: ', type: 'geheim\r' },
      { waitFor: 'continue: ', type: 'yes\r' },
    ]);

    expect(screen.trimEnd().split('\n')).toEqual([
      'Email: a@example.org',
      'Password: ',
      'Did you save them? Type "yes" to continue: yes',
      'Finished.',
    ]);
    expect(exitCode).toBe(0);
  });
});
