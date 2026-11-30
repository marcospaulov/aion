import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { APP_ENV } from '../config/config.module';
import type { AppEnv } from '../config/env';
import * as schema from './schema';

export type AppDatabase = NodePgDatabase<typeof schema>;

export interface DatabaseClient {
  pool: Pool;
  db: AppDatabase;
}

/** Creates a node-postgres Pool and typed Drizzle ORM client for the given URL. */
export function createDatabaseClient(databaseUrl: string): DatabaseClient {
  const pool = new Pool({
    connectionString: databaseUrl,
  });
  const db = drizzle({ client: pool, schema });

  return { pool, db };
}

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly pool: Pool;
  readonly db: AppDatabase;

  constructor(@Inject(APP_ENV) env: AppEnv) {
    const client = createDatabaseClient(env.databaseUrl);
    this.pool = client.pool;
    this.db = client.db;
  }

  async checkConnection(): Promise<void> {
    await this.pool.query('SELECT 1');
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
