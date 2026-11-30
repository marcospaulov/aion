import type { InstitutionRole } from '@repo/api';

import type { MembershipWithUser } from './membership.entity';

export const MEMBERSHIPS_REPOSITORY = Symbol('MEMBERSHIPS_REPOSITORY');

export interface MembershipsRepositoryPort {
  listByInstitution(institutionId: string): Promise<MembershipWithUser[]>;
  findByIdInInstitution(
    institutionId: string,
    membershipId: string,
  ): Promise<MembershipWithUser | null>;
  findByUserInInstitution(
    institutionId: string,
    userId: string,
  ): Promise<MembershipWithUser | null>;
  countManagers(institutionId: string): Promise<number>;
  create(input: {
    institutionId: string;
    userId: string;
    role: InstitutionRole;
  }): Promise<MembershipWithUser>;
  updateRole(input: {
    institutionId: string;
    membershipId: string;
    role: InstitutionRole;
  }): Promise<MembershipWithUser | null>;
  deleteInInstitution(
    institutionId: string,
    membershipId: string,
  ): Promise<boolean>;
}
