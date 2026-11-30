import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import { UsersService } from '../../modules/users/users.service';
import type { AuthenticatedClerkUser } from '../auth/auth.types';
import { DatabaseService } from '../database/database.service';
import { institutionMemberships } from '../database/schema';
import type { TenantContext } from './tenant-context';
import { andInstitutionScope } from './tenant-scope';

export const TENANT_MEMBERSHIP_RESOLVER = Symbol('TENANT_MEMBERSHIP_RESOLVER');

export interface TenantMembershipResolverPort {
  findMembership(
    authUser: AuthenticatedClerkUser,
    institutionId: string,
  ): Promise<TenantContext | null>;
}

@Injectable()
export class DrizzleTenantMembershipResolver implements TenantMembershipResolverPort {
  constructor(
    private readonly usersService: UsersService,
    private readonly databaseService: DatabaseService,
  ) {}

  async findMembership(
    authUser: AuthenticatedClerkUser,
    institutionId: string,
  ): Promise<TenantContext | null> {
    const user = await this.usersService.resolveAuthenticatedUser(authUser);

    const [membership] = await this.databaseService.db
      .select({
        institutionId: institutionMemberships.institutionId,
        userId: institutionMemberships.userId,
        role: institutionMemberships.role,
      })
      .from(institutionMemberships)
      .where(
        andInstitutionScope(
          institutionMemberships.institutionId,
          institutionId,
          eq(institutionMemberships.userId, user.id),
        ),
      )
      .limit(1);

    if (!membership) {
      return null;
    }

    return {
      institutionId: membership.institutionId,
      userId: membership.userId,
      clerkUserId: authUser.clerkUserId,
      role: membership.role,
    };
  }
}
