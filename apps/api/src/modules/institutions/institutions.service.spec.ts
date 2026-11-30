import { describe, expect, it, vi } from 'vitest';

import {
  ConflictError,
  DomainValidationError,
} from '../../shared/domain/domain-error';
import type { UsersService } from '../users/users.service';
import type { InstitutionsRepositoryPort } from './institutions.repository';
import {
  InstitutionsService,
  slugifyInstitutionName,
} from './institutions.service';

describe('InstitutionsService', () => {
  const now = new Date('2026-11-29T12:00:00.000Z');
  const authUser = {
    clerkUserId: 'clerk_1',
    email: 'manager@alpha.edu',
    fullName: 'Alice Manager',
  };

  it('slugifies institution names and rejects empty slugs', () => {
    expect(slugifyInstitutionName('  Alpha Academy 2026! ')).toBe(
      'alpha-academy-2026',
    );
    expect(() => slugifyInstitutionName('---')).toThrow(DomainValidationError);
  });

  it('creates an institution with creator as MANAGER', async () => {
    const repo: InstitutionsRepositoryPort = {
      findById: vi.fn(),
      findBySlug: vi.fn().mockResolvedValueOnce(null),
      createWithManager: vi.fn().mockResolvedValueOnce({
        id: 'inst-1',
        name: 'Alpha Academy',
        slug: 'alpha-academy',
        createdAt: now,
        updatedAt: now,
      }),
      updateById: vi.fn(),
    };

    const usersService = {
      resolveAuthenticatedUser: vi.fn().mockResolvedValueOnce({
        id: 'user-1',
        clerkUserId: 'clerk_1',
        email: 'manager@alpha.edu',
        fullName: 'Alice Manager',
        createdAt: now,
        updatedAt: now,
      }),
    } as unknown as UsersService;

    const service = new InstitutionsService(repo, usersService);
    const result = await service.create(authUser, { name: 'Alpha Academy' });

    expect(result).toEqual({
      id: 'inst-1',
      name: 'Alpha Academy',
      slug: 'alpha-academy',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
    expect(repo.createWithManager).toHaveBeenCalledWith({
      name: 'Alpha Academy',
      slug: 'alpha-academy',
      creatorUserId: 'user-1',
    });
  });

  it('rejects duplicate institution slugs and empty updates', async () => {
    const repo: InstitutionsRepositoryPort = {
      findById: vi.fn(),
      findBySlug: vi.fn().mockResolvedValueOnce({
        id: 'inst-existing',
        name: 'Alpha Academy',
        slug: 'alpha-academy',
        createdAt: now,
        updatedAt: now,
      }),
      createWithManager: vi.fn(),
      updateById: vi.fn(),
    };

    const service = new InstitutionsService(repo, {} as UsersService);

    await expect(
      service.create(authUser, { name: 'Alpha Academy' }),
    ).rejects.toBeInstanceOf(ConflictError);

    await expect(
      service.updateCurrent(
        {
          institutionId: 'inst-1',
          userId: 'user-1',
          clerkUserId: 'clerk_1',
          role: 'MANAGER',
        },
        {},
      ),
    ).rejects.toBeInstanceOf(DomainValidationError);
  });
});
