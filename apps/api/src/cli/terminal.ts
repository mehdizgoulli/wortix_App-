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

/** Only a clear "yes" counts, so Enter is always the safe answer. */
export async function confirm(terminal: Terminal, question: string): Promise<boolean> {
  return (await terminal.ask(`${question} Type "yes" to continue: `)).trim() === 'yes';
}

/** Needs a real terminal, so a password never comes from a pipe, a file or shell history. */
export function openTerminal(): Terminal {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new CancelledError('Run this command yourself in a terminal.');
  }

  const prompt = async (question: string, isSecret: boolean): Promise<string> => {
    process.stdout.write(question);
    const output = new Writable({
      write: (chunk: Buffer, _encoding, done) => {
        if (!isSecret) process.stdout.write(chunk);
        done();
      },
    });
    const reader = createInterface({ input: process.stdin, output, terminal: true });
    const cancelled = new Promise<never>((_resolve, reject) => {
      reader.once('SIGINT', () => {
        reject(new CancelledError('Cancelled.'));
      });
      reader.once('close', () => {
        reject(new CancelledError('Cancelled.'));
      });
    });
    try {
      return await Promise.race([reader.question(''), cancelled]);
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
