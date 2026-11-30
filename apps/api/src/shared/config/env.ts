import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export type NodeEnv = 'development' | 'test' | 'production';

export interface AppEnv {
  nodeEnv: NodeEnv;
  apiPort: number;
  webOrigin: string;
  databaseUrl: string;
  clerkSecretKey: string;
}

const VALID_NODE_ENVS = new Set<NodeEnv>(['development', 'test', 'production']);

const TEST_DEFAULTS: AppEnv = {
  nodeEnv: 'test',
  apiPort: 3000,
  webOrigin: 'http://localhost:3001',
  databaseUrl: 'postgresql://postgres:postgres@localhost:5432/aion_test',
  clerkSecretKey: 'sk_test_aion_test_key',
};

function parsePort(value: string | undefined, defaultPort: number): number {
  if (value === undefined || value.trim() === '') {
    return defaultPort;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error('API_PORT must be an integer between 1 and 65535');
  }

  return parsed;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function parseEnv(raw: Record<string, string | undefined>): AppEnv {
  const rawNodeEnv = raw.NODE_ENV?.trim() || 'development';
  if (!VALID_NODE_ENVS.has(rawNodeEnv as NodeEnv)) {
    throw new Error(
      `Invalid NODE_ENV "${rawNodeEnv}". Expected one of: development, test, production.`,
    );
  }

  const nodeEnv = rawNodeEnv as NodeEnv;
  const errors: string[] = [];

  let apiPort = TEST_DEFAULTS.apiPort;
  try {
    apiPort = parsePort(raw.API_PORT ?? raw.PORT, TEST_DEFAULTS.apiPort);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'API_PORT is invalid');
  }

  if (nodeEnv === 'test') {
    const webOrigin = raw.WEB_ORIGIN?.trim() || TEST_DEFAULTS.webOrigin;
    if (!isValidHttpUrl(webOrigin)) {
      errors.push('WEB_ORIGIN must be a valid http:// or https:// URL');
    }

    const databaseUrl = raw.DATABASE_URL?.trim() || TEST_DEFAULTS.databaseUrl;
    if (
      !databaseUrl.startsWith('postgres://') &&
      !databaseUrl.startsWith('postgresql://')
    ) {
      errors.push('DATABASE_URL must start with postgres:// or postgresql://');
    }

    const clerkSecretKey =
      raw.CLERK_SECRET_KEY?.trim() || TEST_DEFAULTS.clerkSecretKey;

    if (errors.length > 0) {
      throw new Error(
        `Invalid environment configuration:\n- ${errors.join('\n- ')}`,
      );
    }

    return {
      nodeEnv,
      apiPort,
      webOrigin,
      databaseUrl,
      clerkSecretKey,
    };
  }

  const webOrigin = raw.WEB_ORIGIN?.trim();
  if (!webOrigin) {
    errors.push('WEB_ORIGIN is required');
  } else if (!isValidHttpUrl(webOrigin)) {
    errors.push('WEB_ORIGIN must be a valid http:// or https:// URL');
  }

  const databaseUrl = raw.DATABASE_URL?.trim();
  if (!databaseUrl) {
    errors.push('DATABASE_URL is required');
  } else if (
    !databaseUrl.startsWith('postgres://') &&
    !databaseUrl.startsWith('postgresql://')
  ) {
    errors.push('DATABASE_URL must start with postgres:// or postgresql://');
  }

  const clerkSecretKey = raw.CLERK_SECRET_KEY?.trim();
  if (!clerkSecretKey) {
    errors.push('CLERK_SECRET_KEY is required');
  }

  if (errors.length > 0) {
    throw new Error(
      `Invalid environment configuration:\n- ${errors.join('\n- ')}`,
    );
  }

  return {
    nodeEnv,
    apiPort,
    webOrigin: webOrigin!,
    databaseUrl: databaseUrl!,
    clerkSecretKey: clerkSecretKey!,
  };
}

function loadDotEnvFiles(): void {
  if (typeof process.loadEnvFile !== 'function') {
    return;
  }

  const candidatePaths = [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../../.env'),
  ];

  for (const envPath of candidatePaths) {
    if (existsSync(envPath)) {
      process.loadEnvFile(envPath);
    }
  }
}

export function loadEnv(raw?: Record<string, string | undefined>): AppEnv {
  if (raw) {
    return parseEnv(raw);
  }

  if (process.env.NODE_ENV !== 'test') {
    loadDotEnvFiles();
  }

  return parseEnv(process.env);
}
