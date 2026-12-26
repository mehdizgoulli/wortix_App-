import 'reflect-metadata';
import { readEnvOrExit } from './config/read-env-or-exit.js';
import { createApp } from './create-app.js';

const env = readEnvOrExit();
const app = await createApp(env);
await app.listen(env.API_PORT, env.API_HOST);
