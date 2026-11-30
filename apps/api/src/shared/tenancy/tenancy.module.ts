import { Global, Module } from '@nestjs/common';

import { UsersModule } from '../../modules/users/users.module';
import { RolesGuard } from './roles.guard';
import {
  DrizzleTenantMembershipResolver,
  TENANT_MEMBERSHIP_RESOLVER,
} from './tenant-membership.resolver';
import { TenantGuard } from './tenant.guard';

@Global()
@Module({
  imports: [UsersModule],
  providers: [
    {
      provide: TENANT_MEMBERSHIP_RESOLVER,
      useClass: DrizzleTenantMembershipResolver,
    },
    TenantGuard,
    RolesGuard,
  ],
  exports: [TENANT_MEMBERSHIP_RESOLVER, TenantGuard, RolesGuard],
})
export class TenancyModule {}
