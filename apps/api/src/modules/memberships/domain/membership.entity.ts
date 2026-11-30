import type { InstitutionRole } from '@repo/api';

export interface MembershipWithUser {
  id: string;
  institutionId: string;
  userId: string;
  email: string;
  fullName: string;
  role: InstitutionRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMembershipCommand {
  email: string;
  fullName?: string;
  role: InstitutionRole;
}

export interface UpdateMembershipRoleCommand {
  role: InstitutionRole;
}
