import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { ForbiddenAccessError } from '../domain/domain-error';
import type { TenantContext as TenantContextValue } from './tenant-context';

/** Extracts the active institution membership context validated by TenantGuard. */
export const TenantContext = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantContextValue => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.tenantContext) {
      throw new ForbiddenAccessError('Institution context is required');
    }

    return request.tenantContext;
  },
);
