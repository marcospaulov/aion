import { describe, expect, it, vi } from 'vitest';

import {
  ConflictError,
  DomainValidationError,
  EntityNotFoundError,
} from '../../shared/domain/domain-error';
import type { TenantContext } from '../../shared/tenancy/tenant-context';
import type { CoursesRepositoryPort } from './courses.repository';
import { CoursesService } from './courses.service';

describe('CoursesService', () => {
  const now = new Date('2026-11-30T10:00:00.000Z');
  const tenantA: TenantContext = {
    institutionId: 'inst-a',
    userId: 'user-a',
    clerkUserId: 'clerk_a',
    role: 'MANAGER',
  };

  function makeRepo(
    overrides: Partial<CoursesRepositoryPort> = {},
  ): CoursesRepositoryPort {
    return {
      listByInstitution: vi.fn().mockResolvedValue([]),
      findByIdInInstitution: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
      updateInInstitution: vi.fn().mockResolvedValue(null),
      deleteInInstitution: vi.fn().mockResolvedValue(false),
      ...overrides,
    };
  }

  it('creates and normalizes courses scoped to the active institution', async () => {
    const repo = makeRepo({
      create: vi.fn().mockResolvedValueOnce({
        id: 'course-1',
        institutionId: 'inst-a',
        title: 'Linear Algebra',
        code: 'MATH-101',
        description: 'Vectors and matrices',
        createdAt: now,
        updatedAt: now,
      }),
    });

    const service = new CoursesService(repo);
    const result = await service.create(tenantA, {
      title: '  Linear Algebra  ',
      code: ' math-101 ',
      description: '  Vectors and matrices  ',
    });

    expect(repo.create).toHaveBeenCalledWith({
      institutionId: 'inst-a',
      title: 'Linear Algebra',
      code: 'MATH-101',
      description: 'Vectors and matrices',
    });
    expect(result).toEqual({
      id: 'course-1',
      institutionId: 'inst-a',
      title: 'Linear Algebra',
      code: 'MATH-101',
      description: 'Vectors and matrices',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
  });

  it('rejects blank titles and empty updates', async () => {
    const service = new CoursesService(makeRepo());

    await expect(
      service.create(tenantA, { title: '   ' }),
    ).rejects.toBeInstanceOf(DomainValidationError);

    await expect(
      service.update(tenantA, 'course-1', {}),
    ).rejects.toBeInstanceOf(DomainValidationError);

    await expect(
      service.update(tenantA, 'course-1', { title: '   ' }),
    ).rejects.toBeInstanceOf(DomainValidationError);
  });

  it('propagates conflict errors for duplicate course codes', async () => {
    const repo = makeRepo({
      create: vi
        .fn()
        .mockRejectedValueOnce(
          new ConflictError(
            'Course code is already in use in this institution',
          ),
        ),
    });

    const service = new CoursesService(repo);

    await expect(
      service.create(tenantA, { title: 'Math', code: 'MATH-101' }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('throws EntityNotFoundError when course does not exist in tenant scope', async () => {
    const repo = makeRepo();
    const service = new CoursesService(repo);

    await expect(
      service.findById(tenantA, 'course-other-tenant'),
    ).rejects.toBeInstanceOf(EntityNotFoundError);

    await expect(
      service.update(tenantA, 'course-other-tenant', { title: 'Updated' }),
    ).rejects.toBeInstanceOf(EntityNotFoundError);

    await expect(
      service.remove(tenantA, 'course-other-tenant'),
    ).rejects.toBeInstanceOf(EntityNotFoundError);

    expect(repo.findByIdInInstitution).toHaveBeenCalledWith(
      'inst-a',
      'course-other-tenant',
    );
  });
});
