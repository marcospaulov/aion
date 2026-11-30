import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../auth/auth.types';
import {
  ForbiddenAccessError,
  UnauthorizedAccessError,
} from '../domain/domain-error';
import {
  TENANT_MEMBERSHIP_RESOLVER,
  type TenantMembershipResolverPort,
} from './tenant-membership.resolver';

function readHeaderValue(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }

  if (Array.isArray(value) && value.length === 1) {
    const trimmed = value[0]?.trim();
    return trimmed ? trimmed : null;
  }

  return null;
}

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    @Inject(TENANT_MEMBERSHIP_RESOLVER)
    private readonly membershipResolver: TenantMembershipResolverPort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.authUser) {
      throw new UnauthorizedAccessError('Authentication is required');
    }

    const headerInstitutionId = readHeaderValue(
      request.headers['x-institution-id'],
    );
    const paramInstitutionId =
      typeof request.params?.institutionId === 'string' &&
      request.params.institutionId.trim().length > 0
        ? request.params.institutionId.trim()
        : null;

    if (
      headerInstitutionId &&
      paramInstitutionId &&
      headerInstitutionId !== paramInstitutionId
    ) {
      throw new ForbiddenAccessError('Access denied');
    }

    const institutionId = headerInstitutionId ?? paramInstitutionId;
    if (!institutionId) {
      throw new ForbiddenAccessError('Institution context is required');
    }

    const membership = await this.membershipResolver.findMembership(
      request.authUser,
      institutionId,
    );
    if (!membership) {
      throw new ForbiddenAccessError('Access denied');
    }

    request.tenantContext = membership;
    return true;
  }
}
