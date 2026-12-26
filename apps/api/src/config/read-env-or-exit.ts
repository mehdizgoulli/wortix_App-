import { InvalidEnvError, parseEnv, type Env } from './env.js';
import { loadEnvFile } from './load-env-file.js';

export function readEnvOrExit(): Env {
  loadEnvFile();
  try {
    return parseEnv(process.env);
  } catch (error) {
    if (!(error instanceof InvalidEnvError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
}
