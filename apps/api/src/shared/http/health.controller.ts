import { Controller, Get } from '@nestjs/common';
import type { HealthResponse } from '@repo/api';

@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return {
      status: 'ok',
      service: 'aion-api',
    };
  }
}
