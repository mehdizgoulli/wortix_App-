import { totpCode, totpStep } from '../src/auth/domain/totp.js';
import type { Terminal } from '../src/cli/terminal.js';

/** A fixed text, or a function that reads the screen first. */
type Answer = string | ((shown: string) => string);

/** Types the given answers in order and keeps what was printed or asked. */
export function fakeTerminal(...answers: Answer[]): Terminal & { shown: string } {
  const answer = (question: string): Promise<string> => {
    terminal.shown += `${question}\n`;
    const next = answers.shift();
    if (next === undefined) return Promise.reject(new Error(`No answer for: ${question}`));
    return Promise.resolve(typeof next === 'string' ? next : next(terminal.shown));
  };
  const terminal = {
    shown: '',
    print: (text: string) => void (terminal.shown += `${text}\n`),
    ask: answer,
    askSecret: answer,
  };
  return terminal;
}

/** Does what the phone does with the key on the screen. */
export function readTotpSecret(shown: string): Buffer {
  const key = /^ {2}((?:[A-Z2-7]{4} ?){8})$/m.exec(shown)?.[1]?.replaceAll(' ', '');
  if (!key) throw new Error('No key on the screen');
  const bits = Array.from(key, (letter) =>
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(letter).toString(2).padStart(5, '0'),
  ).join('');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
}

export const typeAppCode = (shown: string): string =>
  totpCode(readTotpSecret(shown), totpStep(new Date()));

export const readRecoveryCodes = (shown: string): string[] =>
  shown.match(/(?:[A-Z2-7]{4}-){3}[A-Z2-7]{4}/g) ?? [];
