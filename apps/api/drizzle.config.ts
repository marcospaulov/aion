import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { defineConfig } from 'drizzle-kit';

function loadLocalEnv(): void {
  if (typeof process.loadEnvFile !== 'function') {
    return;
  }

  for (const envPath of [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../../.env'),
  ]) {
    if (existsSync(envPath)) {
      process.loadEnvFile(envPath);
    }
  }
}

loadLocalEnv();

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/shared/database/schema/index.ts',
  out: './src/shared/database/migrations',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
});
