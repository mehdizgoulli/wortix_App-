import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** Reads the `.env` file in the repository root. On a server the file does not exist. */
export function loadEnvFile(): void {
  const envFile = resolve(import.meta.dirname, '../../../../.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
}
