import { describe, expect, it } from 'vitest';

import { parseEnv } from './env';

describe('parseEnv', () => {
  it('parses valid development environment variables', () => {
    const env = parseEnv({
      NODE_ENV: 'development',
      API_PORT: '3000',
      WEB_ORIGIN: 'http://localhost:3001',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/aion',
      CLERK_SECRET_KEY: 'sk_test_123',
    });

    expect(env).toEqual({
      nodeEnv: 'development',
      apiPort: 3000,
      webOrigin: 'http://localhost:3001',
      databaseUrl: 'postgresql://user:pass@localhost:5432/aion',
      clerkSecretKey: 'sk_test_123',
    });
  });

  it('uses safe defaults when NODE_ENV is test', () => {
    const env = parseEnv({ NODE_ENV: 'test' });

    expect(env.nodeEnv).toBe('test');
    expect(env.apiPort).toBe(3000);
    expect(env.webOrigin).toBe('http://localhost:3001');
    expect(env.databaseUrl).toContain('postgresql://');
    expect(env.clerkSecretKey).toBe('sk_test_aion_test_key');
  });

  it('fails loudly when required variables are missing outside test mode', () => {
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrowError(
      /WEB_ORIGIN is required.*DATABASE_URL is required.*CLERK_SECRET_KEY is required/s,
    );
  });

  it('fails loudly when API_PORT or URLs are invalid', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'development',
        API_PORT: '99999',
        WEB_ORIGIN: 'not-a-url',
        DATABASE_URL: 'mysql://localhost/db',
        CLERK_SECRET_KEY: 'sk_test_123',
      }),
    ).toThrowError(
      /API_PORT must be an integer between 1 and 65535.*WEB_ORIGIN must be a valid http:\/\/ or https:\/\/ URL.*DATABASE_URL must start with postgres:\/\/ or postgresql:\/\//s,
    );
  });

  it('falls back to platform PORT when API_PORT is not set', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      PORT: '10000',
      WEB_ORIGIN: 'https://staging.aion.example',
      DATABASE_URL: 'postgresql://user:pass@ep-demo.neon.tech/aion',
      CLERK_SECRET_KEY: 'sk_test_123',
    });

    expect(env.apiPort).toBe(10000);
  });

  it('rejects unknown NODE_ENV values', () => {
    expect(() => parseEnv({ NODE_ENV: 'staging' })).toThrowError(
      /Invalid NODE_ENV/,
    );
  });
});
