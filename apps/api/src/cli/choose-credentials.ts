import { inGroupsOfFour, toBase32 } from '../auth/domain/base32.js';
import { findTotpStep } from '../auth/domain/totp.js';
import type { isLeakedPassword } from '../auth/leaked-passwords.js';
import type { Credentials } from '../auth/owner.repository.js';
import { hashPassword } from '../auth/password-hash.js';
import { createRecoveryCodes, hashRecoveryCode } from '../auth/recovery-codes.js';
import { createTotpSecret, encryptTotpSecret } from '../auth/totp-secret.js';
import { choosePassword } from './choose-password.js';
import { setupStep } from './setup-step.js';
import { CancelledError, confirm, type Terminal } from './terminal.js';

export interface CredentialOptions {
  encryptionKey: string;
  isLeaked?: typeof isLeakedPassword;
}

/** Nothing is saved here, so stopping at any question changes nothing. */
export async function chooseCredentials(
  terminal: Terminal,
  { encryptionKey, isLeaked }: CredentialOptions,
): Promise<Credentials> {
  const password = await choosePassword(terminal, isLeaked);
  const secret = createTotpSecret();
  const totpLastUsedStep = await connectAuthenticator(terminal, secret);
  const recoveryCodes = await handOverRecoveryCodes(terminal);

  return {
    passwordHash: await hashPassword(password),
    totpSecretEncrypted: encryptTotpSecret(secret, encryptionKey),
    totpLastUsedStep,
    recoveryCodeHashes: recoveryCodes.map(hashRecoveryCode),
  };
}

/** Asks for one code, because a key that was copied wrongly would lock the owner out. */
async function connectAuthenticator(terminal: Terminal, secret: Buffer): Promise<number> {
  terminal.print('\nAdd a new entry in your authenticator app and type this key:');
  terminal.print(`\n  ${inGroupsOfFour(toBase32(secret), ' ')}\n`);
  terminal.print('Name: Wortix. Type: time-based, 6 digits, 30 seconds.');
  for (;;) {
    const code = await terminal.ask(setupStep(4, 'Code from the app: '));
    const step = findTotpStep(secret, code.replaceAll(' ', ''), new Date());
    if (step !== undefined) return step;
    terminal.print('Wrong code. Check the key and the clock of your phone.');
  }
}

async function handOverRecoveryCodes(terminal: Terminal): Promise<string[]> {
  const codes = createRecoveryCodes();
  terminal.print(
    '\nRecovery codes. Each one replaces the app code once, if you lose your phone:\n',
  );
  for (const code of codes) terminal.print(`  ${code}`);
  terminal.print('\nWrite them down now. They are never shown again.');
  if (await confirm(terminal, setupStep(5, 'Did you save them?'))) return codes;
  throw new CancelledError('Cancelled. Nothing was changed.');
}
