import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import type { HealthReadinessResponse, HealthResponse } from '@repo/api';

import { Public } from '../auth/public.decorator';
import { DatabaseService } from '../database/database.service';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get()
  check(): HealthResponse {
    return {
      status: 'ok',
      service: 'aion-api',
    };
  }

  @Get('ready')
  async ready(): Promise<HealthReadinessResponse> {
    try {
      await this.databaseService.checkConnection();
      return {
        status: 'ok',
        service: 'aion-api',
        database: 'up',
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'aion-api',
        database: 'down',
        message: 'Database unavailable',
      });
    }
  }
}
