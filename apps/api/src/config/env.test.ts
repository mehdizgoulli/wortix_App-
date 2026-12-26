import { describe, expect, it } from 'vitest';
import { parseEnv, parseMigrationEnv } from './env.js';

const validEnv = {
  NODE_ENV: 'development',
  APP_ORIGIN: 'http://localhost:3000',
  API_HOST: '0.0.0.0',
  API_PORT: '4000',
  DATABASE_URL: 'postgresql://app:pw@localhost:5433/wortix',
  ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
};

const messageOf = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error.message : '';
  }
  return '';
};

describe('parseEnv', () => {
  it('returns typed values', () => {
    expect(parseEnv(validEnv)).toEqual({ ...validEnv, API_PORT: 4000 });
  });

  it('names every missing variable at once', () => {
    const message = messageOf(() => parseEnv({ NODE_ENV: 'development', API_PORT: '4000' }));

    expect(message).toContain('APP_ORIGIN: missing');
    expect(message).toContain('DATABASE_URL: missing');
    expect(message).not.toContain('API_PORT');
  });

  it('treats an empty variable as missing', () => {
    expect(messageOf(() => parseEnv({ ...validEnv, API_PORT: '' }))).toContain('API_PORT: missing');
  });

  it('never prints the value of an invalid variable', () => {
    const message = messageOf(() => parseEnv({ ...validEnv, DATABASE_URL: 'mysql://u:s3cret@db' }));

    expect(message).toContain('DATABASE_URL: invalid');
    expect(message).not.toContain('s3cret');
  });
});

describe('ENCRYPTION_KEY', () => {
  it.each([
    ['a short key', Buffer.alloc(16).toString('base64')],
    ['text that is not base64', '!'.repeat(44)],
  ])('refuses %s', (_case, key) => {
    expect(messageOf(() => parseEnv({ ...validEnv, ENCRYPTION_KEY: key }))).toContain(
      'ENCRYPTION_KEY: invalid',
    );
  });
});

describe('API_HOST', () => {
  it('stays on this computer unless it is set', () => {
    expect(parseEnv({ ...validEnv, API_HOST: undefined }).API_HOST).toBe('127.0.0.1');
  });
});

describe('parseMigrationEnv', () => {
  it('names the missing migration url', () => {
    expect(messageOf(() => parseMigrationEnv(validEnv))).toContain(
      'DATABASE_MIGRATION_URL: missing',
    );
  });
});
