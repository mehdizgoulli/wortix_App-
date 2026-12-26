import type { Terminal } from '../src/cli/terminal.js';

/** Types the given answers in order and keeps what was printed or asked. */
export function fakeTerminal(...answers: string[]): Terminal & { shown: string } {
  const answer = (question: string): Promise<string> => {
    terminal.shown += `${question}\n`;
    const next = answers.shift();
    return next === undefined
      ? Promise.reject(new Error(`No answer for: ${question}`))
      : Promise.resolve(next);
  };
  const terminal = {
    shown: '',
    print: (text: string) => void (terminal.shown += `${text}\n`),
    ask: answer,
    askSecret: answer,
  };
  return terminal;
}
