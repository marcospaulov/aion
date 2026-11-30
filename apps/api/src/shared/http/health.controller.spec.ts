import { ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DatabaseService } from '../database/database.service';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;
  let checkConnection: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    checkConnection = vi.fn().mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: DatabaseService,
          useValue: { checkConnection },
        },
      ],
    }).compile();

    controller = moduleRef.get(HealthController);
  });

  it('returns service ok status', () => {
    expect(controller.check()).toEqual({
      status: 'ok',
      service: 'aion-api',
    });
  });

  it('returns readiness ok when database connection succeeds', async () => {
    await expect(controller.ready()).resolves.toEqual({
      status: 'ok',
      service: 'aion-api',
      database: 'up',
    });
    expect(checkConnection).toHaveBeenCalledTimes(1);
  });

  it('throws 503 without leaking error details when database check fails', async () => {
    checkConnection.mockRejectedValueOnce(
      new Error('password authentication failed for postgres://secret'),
    );

    let caught: unknown;
    try {
      await controller.ready();
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ServiceUnavailableException);
    const response = (caught as ServiceUnavailableException).getResponse();
    expect(response).toEqual({
      status: 'error',
      service: 'aion-api',
      database: 'down',
      message: 'Database unavailable',
    });
  });
});
