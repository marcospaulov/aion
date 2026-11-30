import { describe, expect, it, vi } from 'vitest';

import type { UserRecord } from '../../shared/database/schema';
import type { UsersRepositoryPort } from './users.repository';
import { UsersService } from './users.service';

describe('UsersService', () => {
  it('resolves first-time sign-in idempotently and returns memberships', async () => {
    const userRecord: UserRecord = {
      id: 'user-1',
      clerkUserId: 'clerk_123',
      email: 'manager@alpha.edu',
      fullName: 'Alice Manager',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const repo: UsersRepositoryPort = {
      findByClerkUserId: vi.fn(),
      findByEmail: vi.fn(),
      findById: vi.fn(),
      upsertFromClerkIdentity: vi.fn().mockResolvedValue(userRecord),
      createPendingUser: vi.fn(),
      findMembershipsForUser: vi.fn().mockResolvedValue([
        {
          id: 'mem-1',
          institutionId: 'inst-1',
          institutionName: 'Alpha Academy',
          institutionSlug: 'alpha-academy',
          role: 'MANAGER',
        },
      ]),
    };

    const service = new UsersService(repo);
    const profile = await service.getProfileWithMemberships({
      clerkUserId: 'clerk_123',
      email: 'manager@alpha.edu',
      fullName: 'Alice Manager',
    });

    expect(profile).toEqual({
      id: 'user-1',
      clerkUserId: 'clerk_123',
      email: 'manager@alpha.edu',
      fullName: 'Alice Manager',
      memberships: [
        {
          id: 'mem-1',
          institutionId: 'inst-1',
          institutionName: 'Alpha Academy',
          institutionSlug: 'alpha-academy',
          role: 'MANAGER',
        },
      ],
    });
    expect(repo.upsertFromClerkIdentity).toHaveBeenCalledTimes(1);
  });

  it('returns existing user or creates pending user by normalized email', async () => {
    const createdUser: UserRecord = {
      id: 'user-2',
      clerkUserId: 'pending:uuid',
      email: 'teacher@alpha.edu',
      fullName: 'Arthur Teacher',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const repo: UsersRepositoryPort = {
      findByClerkUserId: vi.fn(),
      findByEmail: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(createdUser),
      findById: vi.fn(),
      upsertFromClerkIdentity: vi.fn(),
      createPendingUser: vi.fn().mockResolvedValue(createdUser),
      findMembershipsForUser: vi.fn(),
    };

    const service = new UsersService(repo);

    const first = await service.findOrCreateByEmail(
      '  Teacher@Alpha.Edu ',
      'Arthur Teacher',
    );
    expect(first).toEqual(createdUser);
    expect(repo.createPendingUser).toHaveBeenCalledWith(
      'teacher@alpha.edu',
      'Arthur Teacher',
    );

    const second = await service.findOrCreateByEmail('teacher@alpha.edu');
    expect(second).toEqual(createdUser);
    expect(repo.createPendingUser).toHaveBeenCalledTimes(1);
  });
});
