import { Module } from '@nestjs/common';

import { AppConfigModule } from './shared/config/config.module';
import { HealthController } from './shared/http/health.controller';

@Module({
  imports: [AppConfigModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
