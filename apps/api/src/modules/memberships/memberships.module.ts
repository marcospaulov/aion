import { Module } from '@nestjs/common';

import { UsersModule } from '../users/users.module';
import { MembershipsService } from './application/memberships.service';
import { MEMBERSHIPS_REPOSITORY } from './domain/memberships.repository.port';
import { DrizzleMembershipsRepository } from './infrastructure/drizzle-memberships.repository';
import { MembershipsController } from './presentation/memberships.controller';

@Module({
  imports: [UsersModule],
  controllers: [MembershipsController],
  providers: [
    MembershipsService,
    {
      provide: MEMBERSHIPS_REPOSITORY,
      useClass: DrizzleMembershipsRepository,
    },
  ],
  exports: [MembershipsService, MEMBERSHIPS_REPOSITORY],
})
export class MembershipsModule {}
