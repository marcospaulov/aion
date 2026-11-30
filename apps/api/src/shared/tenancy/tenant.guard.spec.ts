import { describe, expect, it, vi } from 'vitest';

import type { AuthenticatedRequest } from '../auth/auth.types';
import {
  ForbiddenAccessError,
  UnauthorizedAccessError,
} from '../domain/domain-error';
import type { TenantMembershipResolverPort } from './tenant-membership.resolver';
import { TenantGuard } from './tenant.guard';

function createHttpContext(options: {
  authUser?: AuthenticatedRequest['authUser'];
  headerInstitutionId?: string;
  paramInstitutionId?: string;
}) {
  const request = {
    authUser: options.authUser,
    headers: options.headerInstitutionId
      ? { 'x-institution-id': options.headerInstitutionId }
      : {},
    params: options.paramInstitutionId
      ? { institutionId: options.paramInstitutionId }
      : {},
  } as unknown as AuthenticatedRequest;

  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  };

  return { context: context as never, request };
}

describe('TenantGuard', () => {
  const authUser = {
    clerkUserId: 'clerk_1',
    email: 'manager@alpha.edu',
    fullName: 'Alice Manager',
  };

  it('rejects unauthenticated requests with UnauthorizedAccessError', async () => {
    const resolver: TenantMembershipResolverPort = {
      findMembership: vi.fn(),
    };
    const guard = new TenantGuard(resolver);

    const { context } = createHttpContext({ headerInstitutionId: 'inst-1' });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedAccessError,
    );
  });

  it('rejects requests without institution context', async () => {
    const resolver: TenantMembershipResolverPort = {
      findMembership: vi.fn(),
    };
    const guard = new TenantGuard(resolver);

    const { context } = createHttpContext({ authUser });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenAccessError,
    );
  });

  it('rejects mismatched header and route param institution IDs', async () => {
    const resolver: TenantMembershipResolverPort = {
      findMembership: vi.fn(),
    };
    const guard = new TenantGuard(resolver);

    const { context } = createHttpContext({
      authUser,
      headerInstitutionId: 'inst-1',
      paramInstitutionId: 'inst-2',
    });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenAccessError,
    );
    expect(resolver.findMembership).not.toHaveBeenCalled();
  });

  it('rejects non-member institution access with ForbiddenAccessError', async () => {
    const resolver: TenantMembershipResolverPort = {
      findMembership: vi.fn().mockResolvedValueOnce(null),
    };
    const guard = new TenantGuard(resolver);

    const { context } = createHttpContext({
      authUser,
      headerInstitutionId: 'inst-other',
    });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenAccessError,
    );
  });

  it('attaches verified tenantContext when membership exists', async () => {
    const tenantContext = {
      institutionId: 'inst-1',
      userId: 'user-1',
      clerkUserId: 'clerk_1',
      role: 'MANAGER' as const,
    };
    const resolver: TenantMembershipResolverPort = {
      findMembership: vi.fn().mockResolvedValueOnce(tenantContext),
    };
    const guard = new TenantGuard(resolver);

    const { context, request } = createHttpContext({
      authUser,
      headerInstitutionId: 'inst-1',
    });
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.tenantContext).toEqual(tenantContext);
  });
});
