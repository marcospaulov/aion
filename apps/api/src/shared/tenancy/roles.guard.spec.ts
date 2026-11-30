import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { ForbiddenAccessError } from '../domain/domain-error';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';

class SampleController {
  openToMembers() {}

  @Roles('MANAGER')
  managerOnly() {}

  @Roles('MANAGER', 'TEACHER')
  staffOnly() {}
}

function createContext(
  handlerName: 'openToMembers' | 'managerOnly' | 'staffOnly',
  role?: 'MANAGER' | 'TEACHER' | 'STUDENT',
) {
  const request = {
    tenantContext: role
      ? {
          institutionId: 'inst-1',
          userId: 'user-1',
          clerkUserId: 'clerk_1',
          role,
        }
      : undefined,
  } as AuthenticatedRequest;

  const handler = SampleController.prototype[handlerName];
  return {
    getHandler: () => handler,
    getClass: () => SampleController,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as never;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('allows routes without @Roles metadata', () => {
    expect(guard.canActivate(createContext('openToMembers', 'STUDENT'))).toBe(
      true,
    );
  });

  it('allows matching role and rejects insufficient role', () => {
    expect(guard.canActivate(createContext('managerOnly', 'MANAGER'))).toBe(
      true,
    );
    expect(guard.canActivate(createContext('staffOnly', 'TEACHER'))).toBe(true);

    expect(() =>
      guard.canActivate(createContext('managerOnly', 'TEACHER')),
    ).toThrow(ForbiddenAccessError);
    expect(() =>
      guard.canActivate(createContext('managerOnly', 'STUDENT')),
    ).toThrow(ForbiddenAccessError);
    expect(() => guard.canActivate(createContext('managerOnly'))).toThrow(
      ForbiddenAccessError,
    );
  });
});
