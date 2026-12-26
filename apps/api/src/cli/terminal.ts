import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

export interface Terminal {
  print(text: string): void;
  ask(question: string): Promise<string>;
  /** Shows nothing while typing. */
  askSecret(question: string): Promise<string>;
}

export class CancelledError extends Error {
  override name = 'CancelledError';
}

/** Only a clear "yes" or "no" counts. Enter or a typing mistake asks again. */
export async function confirm(terminal: Terminal, question: string): Promise<boolean> {
  for (;;) {
    const answer = await terminal.ask(`${question} Type "yes" to continue: `);
    const normalized = answer.trim().toLowerCase();
    if (normalized === 'yes') return true;
    if (normalized === 'no') return false;
    terminal.print('Please type "yes" or "no".');
  }
}

const silentOutput = () =>
  new Writable({
    write: (_chunk, _encoding, done) => {
      done();
    },
  });

/** Needs a real terminal, so a password never comes from a pipe, a file or shell history. */
export function openTerminal(): Terminal {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new CancelledError('Run this command yourself in a terminal.');
  }

  const prompt = async (question: string, isSecret: boolean): Promise<string> => {
    const output = isSecret ? silentOutput() : process.stdout;
    const reader = createInterface({ input: process.stdin, output, terminal: true });
    // Only after the reader has started, because from then on the terminal shows no typed letters.
    if (isSecret) process.stdout.write(question);
    const cancelled = new Promise<never>((_resolve, reject) => {
      reader.once('SIGINT', () => {
        reject(new CancelledError('Cancelled.'));
      });
      reader.once('close', () => {
        reject(new CancelledError('Cancelled.'));
      });
    });
    try {
      return await Promise.race([reader.question(question), cancelled]);
    } finally {
      reader.close();
      if (isSecret) process.stdout.write('\n');
    }
  };

  return {
    print: (text) => void process.stdout.write(`${text}\n`),
    ask: (question) => prompt(question, false),
    askSecret: (question) => prompt(question, true),
  };
}
