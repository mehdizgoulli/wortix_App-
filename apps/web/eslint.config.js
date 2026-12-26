import { baseConfig } from '@wortix/config/eslint';
import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [...nextVitals, ...baseConfig(import.meta.dirname), { ignores: ['next-env.d.ts'] }];

export default config;
