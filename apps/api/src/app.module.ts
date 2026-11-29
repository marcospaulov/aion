import { Module } from '@nestjs/common';

import { AppConfigModule } from './shared/config/config.module';
import { DatabaseModule } from './shared/database/database.module';
import { HealthController } from './shared/http/health.controller';

@Module({
  imports: [AppConfigModule, DatabaseModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
