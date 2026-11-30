import { describe, expect, it, vi } from 'vitest';

import {
  ConflictError,
  DomainValidationError,
  EntityNotFoundError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import type { UsersService } from '../../users/users.service';
import type { MembershipWithUser } from '../domain/membership.entity';
import type { MembershipsRepositoryPort } from '../domain/memberships.repository.port';
import { MembershipsService } from './memberships.service';

describe('MembershipsService', () => {
  const now = new Date('2026-11-29T12:00:00.000Z');
  const tenant: TenantContext = {
    institutionId: 'inst-alpha',
    userId: 'user-mgr',
    clerkUserId: 'clerk_mgr',
    role: 'MANAGER',
  };

  const managerMember: MembershipWithUser = {
    id: 'mem-mgr',
    institutionId: 'inst-alpha',
    userId: 'user-mgr',
    email: 'manager@alpha.edu',
    fullName: 'Alice Manager',
    role: 'MANAGER',
    createdAt: now,
    updatedAt: now,
  };

  it('prevents demoting or removing the last MANAGER in an institution', async () => {
    const repo: MembershipsRepositoryPort = {
      listByInstitution: vi.fn(),
      findByIdInInstitution: vi.fn().mockResolvedValue(managerMember),
      findByUserInInstitution: vi.fn(),
      countManagers: vi.fn().mockResolvedValue(1),
      create: vi.fn(),
      updateRole: vi.fn(),
      deleteInInstitution: vi.fn(),
    };

    const service = new MembershipsService(repo, {} as UsersService);

    await expect(
      service.updateRole(tenant, 'mem-mgr', { role: 'TEACHER' }),
    ).rejects.toBeInstanceOf(DomainValidationError);
    expect(repo.updateRole).not.toHaveBeenCalled();

    await expect(service.remove(tenant, 'mem-mgr')).rejects.toBeInstanceOf(
      DomainValidationError,
    );
    expect(repo.deleteInInstitution).not.toHaveBeenCalled();
  });

  it('masks cross-tenant or missing membership IDs with EntityNotFoundError', async () => {
    const repo: MembershipsRepositoryPort = {
      listByInstitution: vi.fn(),
      findByIdInInstitution: vi.fn().mockResolvedValue(null),
      findByUserInInstitution: vi.fn(),
      countManagers: vi.fn(),
      create: vi.fn(),
      updateRole: vi.fn(),
      deleteInInstitution: vi.fn(),
    };

    const service = new MembershipsService(repo, {} as UsersService);

    await expect(
      service.updateRole(tenant, 'mem-beta', { role: 'STUDENT' }),
    ).rejects.toBeInstanceOf(EntityNotFoundError);
    await expect(service.remove(tenant, 'mem-beta')).rejects.toBeInstanceOf(
      EntityNotFoundError,
    );
  });

  it('rejects duplicate membership in the same institution', async () => {
    const repo: MembershipsRepositoryPort = {
      listByInstitution: vi.fn(),
      findByIdInInstitution: vi.fn(),
      findByUserInInstitution: vi.fn().mockResolvedValue(managerMember),
      countManagers: vi.fn(),
      create: vi.fn(),
      updateRole: vi.fn(),
      deleteInInstitution: vi.fn(),
    };
    const usersService = {
      findOrCreateByEmail: vi.fn().mockResolvedValue({
        id: 'user-mgr',
        clerkUserId: 'clerk_mgr',
        email: 'manager@alpha.edu',
        fullName: 'Alice Manager',
        createdAt: now,
        updatedAt: now,
      }),
    } as unknown as UsersService;

    const service = new MembershipsService(repo, usersService);
    await expect(
      service.add(tenant, { email: 'manager@alpha.edu', role: 'TEACHER' }),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});
