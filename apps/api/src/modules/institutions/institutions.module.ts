import { Module } from '@nestjs/common';

import { UsersModule } from '../users/users.module';
import { InstitutionsController } from './institutions.controller';
import {
  DrizzleInstitutionsRepository,
  INSTITUTIONS_REPOSITORY,
} from './institutions.repository';
import { InstitutionsService } from './institutions.service';

@Module({
  imports: [UsersModule],
  controllers: [InstitutionsController],
  providers: [
    InstitutionsService,
    {
      provide: INSTITUTIONS_REPOSITORY,
      useClass: DrizzleInstitutionsRepository,
    },
  ],
  exports: [InstitutionsService, INSTITUTIONS_REPOSITORY],
})
export class InstitutionsModule {}
