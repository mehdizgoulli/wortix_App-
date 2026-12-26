import { spawn } from 'node:child_process';

interface Step {
  waitFor: string;
  type: string;
}

/** Runs a command in a real terminal of 80 columns (`script` from util-linux) and types answers. */
export const runInTerminal = (command: string, steps: Step[], env: NodeJS.ProcessEnv = {}) =>
  new Promise<{ exitCode: number | null; screen: string }>((done, fail) => {
    const args = ['-q', '-e', '-f', '-c', `stty cols 80; ${command}`, '/dev/null'];
    const child = spawn('script', args, { env: { ...process.env, TERM: 'xterm', ...env } });
    const remaining = [...steps];
    let output = '';
    let answeredUntil = 0;
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      output += chunk;
      const [next] = remaining;
      const found = next ? output.indexOf(next.waitFor, answeredUntil) : -1;
      if (!next || found === -1) return;
      answeredUntil = found + next.waitFor.length;
      remaining.shift();
      child.stdin.write(next.type);
    });
    child.once('error', fail);
    child.once('close', (exitCode) => {
      done({ exitCode, screen: drawScreen(output) });
    });
  });

/** What a person sees at the end. Knows only the control codes that readline uses. */
export function drawScreen(output: string): string {
  const lines = [''];
  let column = 0;
  // eslint-disable-next-line no-control-regex -- Terminal output is made of control characters.
  for (const [token, count, action] of output.matchAll(/\x1b\[\??([\d;]*)([A-Za-z])|[^]/g)) {
    const line = lines.at(-1) ?? '';
    if (action === 'G') column = Number(count || 1) - 1;
    else if (action === 'J' || action === 'K') lines[lines.length - 1] = line.slice(0, column);
    else if (action) continue;
    else if (token === '\r') column = 0;
    else if (token === '\n') lines.push('');
    else {
      lines[lines.length - 1] =
        line.slice(0, column).padEnd(column) + token + line.slice(column + 1);
      column += 1;
    }
  }
  return lines.join('\n');
}
