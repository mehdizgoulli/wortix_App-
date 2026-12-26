import 'reflect-metadata';
import { InvalidEnvError, parseEnv, type Env } from './config/env.js';
import { loadEnvFile } from './config/load-env-file.js';
import { createApp } from './create-app.js';

function readEnvOrExit(): Env {
  loadEnvFile();
  try {
    return parseEnv(process.env);
  } catch (error) {
    if (!(error instanceof InvalidEnvError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
}

const env = readEnvOrExit();
const app = await createApp(env);
await app.listen(env.API_PORT, env.API_HOST);
