import { beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  LessonRecord,
  MaterialRecord,
} from '../../../shared/database/schema';
import {
  DomainValidationError,
  EntityNotFoundError,
  ForbiddenAccessError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import type { ClassesService } from '../../classes/application/classes.service';
import type { LessonsService } from '../../lessons/lessons.service';
import type { MaterialsRepositoryPort } from '../domain/materials.repository.port';
import { MaterialsService } from './materials.service';

const INST_A = '11111111-1111-4111-8111-111111111111';
const INST_B = '22222222-2222-4222-8222-222222222222';
const CLASS_A = '33333333-3333-4333-8333-333333333333';
const LESSON_PUBLISHED = '44444444-4444-4444-8444-444444444444';
const LESSON_DRAFT = '55555555-5555-4555-8555-555555555555';
const MAT_1 = '66666666-6666-4666-8666-666666666666';
const MAT_2 = '77777777-7777-4777-8777-777777777777';

function createTenant(overrides: Partial<TenantContext> = {}): TenantContext {
  return {
    institutionId: INST_A,
    membershipId: 'mem-1',
    role: 'MANAGER',
    userId: 'user-1',
    ...overrides,
  };
}

function createLesson(overrides: Partial<LessonRecord> = {}): LessonRecord {
  return {
    id: LESSON_PUBLISHED,
    institutionId: INST_A,
    classId: CLASS_A,
    title: 'Lesson 1',
    summary: 'Overview',
    position: 0,
    isPublished: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function createMaterial(
  overrides: Partial<MaterialRecord> = {},
): MaterialRecord {
  return {
    id: MAT_1,
    institutionId: INST_A,
    lessonId: LESSON_PUBLISHED,
    type: 'MARKDOWN',
    title: 'Reading Notes',
    contentMarkdown: '# Hello World',
    externalUrl: null,
    youtubeVideoId: null,
    position: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

describe('MaterialsService', () => {
  let materialsRepo: {
    listByLessonInInstitution: ReturnType<typeof vi.fn>;
    findByIdInInstitution: ReturnType<typeof vi.fn>;
    createInLesson: ReturnType<typeof vi.fn>;
    updateInInstitution: ReturnType<typeof vi.fn>;
    deleteInInstitution: ReturnType<typeof vi.fn>;
    reorderInLesson: ReturnType<typeof vi.fn>;
  };
  let lessonsService: {
    requireLessonInInstitution: ReturnType<typeof vi.fn>;
  };
  let classesService: {
    assertActorCanAccessClass: ReturnType<typeof vi.fn>;
    assertActorCanManageLessonsOrEnrollments: ReturnType<typeof vi.fn>;
  };
  let service: MaterialsService;

  beforeEach(() => {
    materialsRepo = {
      listByLessonInInstitution: vi.fn(),
      findByIdInInstitution: vi.fn(),
      createInLesson: vi.fn(),
      updateInInstitution: vi.fn(),
      deleteInInstitution: vi.fn(),
      reorderInLesson: vi.fn(),
    };
    lessonsService = {
      requireLessonInInstitution: vi.fn(),
    };
    classesService = {
      assertActorCanAccessClass: vi.fn().mockResolvedValue(undefined),
      assertActorCanManageLessonsOrEnrollments: vi
        .fn()
        .mockResolvedValue(undefined),
    };

    service = new MaterialsService(
      materialsRepo as unknown as MaterialsRepositoryPort,
      lessonsService as unknown as LessonsService,
      classesService as unknown as ClassesService,
    );
  });

  it('allows enrolled students to list materials for a published lesson', async () => {
    lessonsService.requireLessonInInstitution.mockResolvedValue(createLesson());
    materialsRepo.listByLessonInInstitution.mockResolvedValue([
      createMaterial(),
    ]);

    const result = await service.listByLesson(
      createTenant({ role: 'STUDENT' }),
      LESSON_PUBLISHED,
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Reading Notes');
    expect(classesService.assertActorCanAccessClass).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'STUDENT' }),
      CLASS_A,
    );
  });

  it('hides materials of unpublished lessons from students', async () => {
    lessonsService.requireLessonInInstitution.mockResolvedValue(
      createLesson({ id: LESSON_DRAFT, isPublished: false }),
    );

    await expect(
      service.listByLesson(createTenant({ role: 'STUDENT' }), LESSON_DRAFT),
    ).rejects.toThrow(EntityNotFoundError);
  });

  it('rejects cross-tenant access without leaking lesson existence', async () => {
    lessonsService.requireLessonInInstitution.mockRejectedValue(
      new EntityNotFoundError('Resource not found'),
    );

    await expect(
      service.listByLesson(
        createTenant({ institutionId: INST_B }),
        LESSON_PUBLISHED,
      ),
    ).rejects.toThrow(EntityNotFoundError);
  });

  it('denies unassigned teacher when creating material', async () => {
    lessonsService.requireLessonInInstitution.mockResolvedValue(createLesson());
    classesService.assertActorCanManageLessonsOrEnrollments.mockRejectedValue(
      new ForbiddenAccessError('Insufficient permissions'),
    );

    await expect(
      service.create(createTenant({ role: 'TEACHER' }), LESSON_PUBLISHED, {
        type: 'YOUTUBE',
        title: 'Video',
        youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
      }),
    ).rejects.toThrow(ForbiddenAccessError);
  });

  it('creates a YouTube material with extracted 11-char video ID', async () => {
    lessonsService.requireLessonInInstitution.mockResolvedValue(createLesson());
    materialsRepo.createInLesson.mockResolvedValue(
      createMaterial({
        type: 'YOUTUBE',
        title: 'Intro Video',
        contentMarkdown: null,
        youtubeVideoId: 'dQw4w9WgXcQ',
      }),
    );

    const created = await service.create(
      createTenant({ role: 'TEACHER' }),
      LESSON_PUBLISHED,
      {
        type: 'YOUTUBE',
        title: 'Intro Video',
        youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s',
      },
    );

    expect(materialsRepo.createInLesson).toHaveBeenCalledWith({
      institutionId: INST_A,
      lessonId: LESSON_PUBLISHED,
      type: 'YOUTUBE',
      title: 'Intro Video',
      contentMarkdown: null,
      externalUrl: null,
      youtubeVideoId: 'dQw4w9WgXcQ',
    });
    expect(created.youtubeVideoId).toBe('dQw4w9WgXcQ');
  });

  it('validates reorder payload contains every lesson material exactly once', async () => {
    lessonsService.requireLessonInInstitution.mockResolvedValue(createLesson());
    materialsRepo.listByLessonInInstitution.mockResolvedValue([
      createMaterial({ id: MAT_1, position: 0 }),
      createMaterial({ id: MAT_2, position: 1 }),
    ]);

    await expect(
      service.reorder(createTenant(), LESSON_PUBLISHED, [MAT_1]),
    ).rejects.toThrow(DomainValidationError);

    materialsRepo.reorderInLesson.mockResolvedValue([
      createMaterial({ id: MAT_2, position: 0 }),
      createMaterial({ id: MAT_1, position: 1 }),
    ]);

    const reordered = await service.reorder(createTenant(), LESSON_PUBLISHED, [
      MAT_2,
      MAT_1,
    ]);
    expect(reordered.map((item) => item.id)).toEqual([MAT_2, MAT_1]);
  });

  it('prevents cross-tenant update and delete', async () => {
    materialsRepo.findByIdInInstitution.mockResolvedValue(null);

    await expect(
      service.update(createTenant({ institutionId: INST_B }), MAT_1, {
        title: 'Hijack',
      }),
    ).rejects.toThrow(EntityNotFoundError);

    await expect(
      service.remove(createTenant({ institutionId: INST_B }), MAT_1),
    ).rejects.toThrow(EntityNotFoundError);
  });
});
