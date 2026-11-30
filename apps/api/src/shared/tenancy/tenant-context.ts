import type { InstitutionRole } from '@repo/api';

export interface TenantContext {
  institutionId: string;
  userId: string;
  clerkUserId: string;
  role: InstitutionRole;
}
