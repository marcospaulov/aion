import { describe, expect, it, vi } from 'vitest';

import {
  DomainValidationError,
  EntityNotFoundError,
  ForbiddenAccessError,
} from '../../shared/domain/domain-error';
import type { TenantContext } from '../../shared/tenancy/tenant-context';
import type { ClassesService } from '../classes/application/classes.service';
import type { LessonsRepositoryPort } from './lessons.repository';
import { LessonsService } from './lessons.service';

describe('LessonsService', () => {
  const now = new Date('2026-11-30T10:00:00.000Z');
  const teacherTenant: TenantContext = {
    institutionId: 'inst-a',
    userId: 'user-tch',
    clerkUserId: 'clerk_tch',
    role: 'TEACHER',
  };
  const studentTenant: TenantContext = {
    institutionId: 'inst-a',
    userId: 'user-stu',
    clerkUserId: 'clerk_stu',
    role: 'STUDENT',
  };

  function makeLessonsRepo(
    overrides: Partial<LessonsRepositoryPort> = {},
  ): LessonsRepositoryPort {
    return {
      listByClassInInstitution: vi.fn().mockResolvedValue([]),
      findByIdInInstitution: vi.fn().mockResolvedValue(null),
      createInClass: vi.fn(),
      updateInInstitution: vi.fn().mockResolvedValue(null),
      deleteInInstitution: vi.fn().mockResolvedValue(false),
      reorderInClass: vi.fn().mockResolvedValue([]),
      ...overrides,
    };
  }

  function makeClassesService(
    overrides: Partial<ClassesService> = {},
  ): ClassesService {
    return {
      requireClassInInstitution: vi.fn().mockResolvedValue({
        id: 'class-1',
        institutionId: 'inst-a',
      }),
      assertActorCanAccessClass: vi.fn().mockResolvedValue(undefined),
      assertActorCanManageLessonsOrEnrollments: vi
        .fn()
        .mockResolvedValue(undefined),
      ...overrides,
    } as unknown as ClassesService;
  }

  it('shows only published lessons to enrolled students and hides drafts', async () => {
    const publishedLesson = {
      id: 'lesson-1',
      institutionId: 'inst-a',
      classId: 'class-1',
      title: 'Intro',
      summary: 'Welcome',
      position: 0,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    };
    const draftLesson = {
      ...publishedLesson,
      id: 'lesson-2',
      title: 'Draft',
      position: 1,
      isPublished: false,
    };

    const lessonsRepo = makeLessonsRepo({
      listByClassInInstitution: vi.fn().mockResolvedValue([publishedLesson]),
      findByIdInInstitution: vi
        .fn()
        .mockResolvedValueOnce(draftLesson)
        .mockResolvedValueOnce(publishedLesson),
    });

    const service = new LessonsService(lessonsRepo, makeClassesService());
    const list = await service.listByClass(studentTenant, 'class-1');

    expect(lessonsRepo.listByClassInInstitution).toHaveBeenCalledWith(
      'inst-a',
      'class-1',
      { publishedOnly: true },
    );
    expect(list).toHaveLength(1);

    await expect(
      service.findById(studentTenant, 'lesson-2'),
    ).rejects.toBeInstanceOf(EntityNotFoundError);

    const visible = await service.findById(studentTenant, 'lesson-1');
    expect(visible.id).toBe('lesson-1');
  });

  it('denies unassigned teachers and non-enrolled students', async () => {
    const classesService = makeClassesService({
      assertActorCanManageLessonsOrEnrollments: vi
        .fn()
        .mockRejectedValue(
          new ForbiddenAccessError('Insufficient permissions'),
        ),
      assertActorCanAccessClass: vi
        .fn()
        .mockRejectedValue(new ForbiddenAccessError('Access denied')),
    });

    const service = new LessonsService(makeLessonsRepo(), classesService);

    await expect(
      service.create(teacherTenant, 'class-1', { title: 'Lesson 1' }),
    ).rejects.toBeInstanceOf(ForbiddenAccessError);

    await expect(
      service.listByClass(studentTenant, 'class-1'),
    ).rejects.toBeInstanceOf(ForbiddenAccessError);
  });

  it('validates exact lesson set before reordering atomically', async () => {
    const lessonA = {
      id: 'lesson-1',
      institutionId: 'inst-a',
      classId: 'class-1',
      title: 'First',
      summary: null,
      position: 0,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    };
    const lessonB = {
      ...lessonA,
      id: 'lesson-2',
      title: 'Second',
      position: 1,
    };

    const lessonsRepo = makeLessonsRepo({
      listByClassInInstitution: vi.fn().mockResolvedValue([lessonA, lessonB]),
      reorderInClass: vi.fn().mockResolvedValue([
        { ...lessonB, position: 0 },
        { ...lessonA, position: 1 },
      ]),
    });

    const service = new LessonsService(lessonsRepo, makeClassesService());

    await expect(
      service.reorder(teacherTenant, 'class-1', ['lesson-1']),
    ).rejects.toBeInstanceOf(DomainValidationError);

    await expect(
      service.reorder(teacherTenant, 'class-1', ['lesson-1', 'lesson-999']),
    ).rejects.toBeInstanceOf(DomainValidationError);

    const reordered = await service.reorder(teacherTenant, 'class-1', [
      'lesson-2',
      'lesson-1',
    ]);
    expect(lessonsRepo.reorderInClass).toHaveBeenCalledWith(
      'inst-a',
      'class-1',
      ['lesson-2', 'lesson-1'],
    );
    expect(reordered.map((item) => item.id)).toEqual(['lesson-2', 'lesson-1']);
  });
});
