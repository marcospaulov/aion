import { describe, expect, it, vi } from 'vitest';

import { loadEnv } from '../config/env';
import { DatabaseService } from './database.service';

describe('DatabaseService', () => {
  it('initializes Drizzle db, runs SELECT 1 on checkConnection, and ends pool on destroy', async () => {
    const env = loadEnv({ NODE_ENV: 'test' });
    const service = new DatabaseService(env);

    expect(service.db).toBeDefined();
    expect(service.pool).toBeDefined();

    const querySpy = vi
      .spyOn(service.pool, 'query')
      .mockResolvedValueOnce({ rows: [{ '?column?': 1 }] } as never);
    const endSpy = vi.spyOn(service.pool, 'end').mockResolvedValueOnce();

    await service.checkConnection();
    expect(querySpy).toHaveBeenCalledWith('SELECT 1');

    await service.onModuleDestroy();
    expect(endSpy).toHaveBeenCalledTimes(1);
  });

  it('propagates errors when checkConnection fails', async () => {
    const env = loadEnv({ NODE_ENV: 'test' });
    const service = new DatabaseService(env);

    vi.spyOn(service.pool, 'query').mockRejectedValueOnce(
      new Error('connection refused'),
    );
    const endSpy = vi.spyOn(service.pool, 'end').mockResolvedValueOnce();

    await expect(service.checkConnection()).rejects.toThrow(
      'connection refused',
    );
    await service.onModuleDestroy();
    expect(endSpy).toHaveBeenCalledTimes(1);
  });
});
