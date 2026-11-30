import type { Request } from 'express';

import type { TenantContext } from '../tenancy/tenant-context';

export interface AuthenticatedClerkUser {
  clerkUserId: string;
  email: string;
  fullName: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedClerkUser;
  tenantContext?: TenantContext;
}
