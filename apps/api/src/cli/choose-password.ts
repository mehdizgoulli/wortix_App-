import {
  findPasswordProblem,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type PasswordProblem,
} from '../auth/domain/password-policy.js';
import { isLeakedPassword, LeakCheckUnavailableError } from '../auth/leaked-passwords.js';
import { setupStep } from './setup-step.js';
import { CancelledError, confirm, type Terminal } from './terminal.js';

const PROBLEM_TEXT: Record<PasswordProblem, string> = {
  TOO_SHORT: `Too short. Use at least ${String(PASSWORD_MIN_LENGTH)} characters.`,
  TOO_LONG: `Too long. Use at most ${String(PASSWORD_MAX_LENGTH)} characters.`,
};

/** Asks until the password is good enough. */
export async function choosePassword(
  terminal: Terminal,
  isLeaked: typeof isLeakedPassword = isLeakedPassword,
): Promise<string> {
  for (;;) {
    const password = await terminal.askSecret(setupStep(2, 'New password (nothing is shown): '));
    const problem = findPasswordProblem(password);
    if (problem) {
      terminal.print(PROBLEM_TEXT[problem]);
      continue;
    }
    if ((await terminal.askSecret(setupStep(3, 'Same password again: '))) !== password) {
      terminal.print('The two passwords are different. Try again.');
      continue;
    }
    if (await isKnownLeak(terminal, password, isLeaked)) {
      terminal.print('This password is in a public list of leaked passwords. Choose another one.');
      continue;
    }
    return password;
  }
}

async function isKnownLeak(
  terminal: Terminal,
  password: string,
  isLeaked: typeof isLeakedPassword,
): Promise<boolean> {
  try {
    return await isLeaked(password);
  } catch (error) {
    if (!(error instanceof LeakCheckUnavailableError)) throw error;
  }

  terminal.print('WARNING: Have I Been Pwned cannot be reached.');
  terminal.print('Your password was NOT checked against known leaks.');
  if (await confirm(terminal, 'Use it without this check?')) return false;
  throw new CancelledError('Cancelled. Nothing was changed. Try again when you are online.');
}
