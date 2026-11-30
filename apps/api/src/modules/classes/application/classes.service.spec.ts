import { describe, expect, it, vi } from 'vitest';

import {
  ConflictError,
  DomainValidationError,
  EntityNotFoundError,
  ForbiddenAccessError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import type { CoursesService } from '../../courses/courses.service';
import type { MembershipsService } from '../../memberships/application/memberships.service';
import type { ClassesRepositoryPort } from '../domain/classes.repository.port';
import { ClassesService } from './classes.service';

describe('ClassesService', () => {
  const now = new Date('2026-11-30T10:00:00.000Z');
  const managerTenant: TenantContext = {
    institutionId: 'inst-a',
    userId: 'user-mgr',
    clerkUserId: 'clerk_mgr',
    role: 'MANAGER',
  };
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

  const sampleClass = {
    id: 'class-1',
    institutionId: 'inst-a',
    courseId: 'course-a',
    courseTitle: 'Calculus I',
    courseCode: 'CALC-101',
    name: 'Morning Cohort',
    term: '2026.2',
    description: null,
    createdAt: now,
    updatedAt: now,
  };

  function makeClassesRepo(
    overrides: Partial<ClassesRepositoryPort> = {},
  ): ClassesRepositoryPort {
    return {
      listByInstitution: vi.fn().mockResolvedValue([]),
      listAssignedToTeacher: vi.fn().mockResolvedValue([]),
      listEnrolledForStudent: vi.fn().mockResolvedValue([]),
      findByIdInInstitution: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
      updateInInstitution: vi.fn().mockResolvedValue(null),
      deleteInInstitution: vi.fn().mockResolvedValue(false),
      isTeacherAssigned: vi.fn().mockResolvedValue(false),
      isStudentEnrolled: vi.fn().mockResolvedValue(false),
      listTeachers: vi.fn().mockResolvedValue([]),
      assignTeacher: vi.fn(),
      removeTeacher: vi.fn().mockResolvedValue(false),
      listEnrollments: vi.fn().mockResolvedValue([]),
      enrollStudent: vi.fn(),
      removeEnrollment: vi.fn().mockResolvedValue(false),
      ...overrides,
    };
  }

  function makeCoursesService(
    overrides: Partial<CoursesService> = {},
  ): CoursesService {
    return {
      findById: vi.fn().mockRejectedValue(new EntityNotFoundError()),
      ...overrides,
    } as unknown as CoursesService;
  }

  function makeMembershipsService(
    overrides: Partial<MembershipsService> = {},
  ): MembershipsService {
    return {
      findByUserInInstitution: vi.fn().mockResolvedValue(null),
      ...overrides,
    } as unknown as MembershipsService;
  }

  it('rejects creating or updating a class with a courseId from another institution', async () => {
    const classesRepo = makeClassesRepo({
      findByIdInInstitution: vi.fn().mockResolvedValue(sampleClass),
    });
    const coursesService = makeCoursesService({
      findById: vi.fn().mockRejectedValue(new EntityNotFoundError()),
    });

    const service = new ClassesService(
      classesRepo,
      coursesService,
      makeMembershipsService(),
    );

    await expect(
      service.create(managerTenant, {
        courseId: 'course-b',
        name: 'Cross Tenant Class',
      }),
    ).rejects.toBeInstanceOf(EntityNotFoundError);

    expect(coursesService.findById).toHaveBeenCalledWith(
      managerTenant,
      'course-b',
    );
    expect(classesRepo.create).not.toHaveBeenCalled();

    await expect(
      service.update(managerTenant, 'class-1', { courseId: 'course-b' }),
    ).rejects.toBeInstanceOf(EntityNotFoundError);
  });

  it('creates a class when courseId belongs to the same institution', async () => {
    const classesRepo = makeClassesRepo({
      create: vi.fn().mockResolvedValueOnce({
        ...sampleClass,
        description: 'Main section',
      }),
    });
    const coursesService = makeCoursesService({
      findById: vi.fn().mockResolvedValueOnce({
        id: 'course-a',
        institutionId: 'inst-a',
        title: 'Calculus I',
        code: 'CALC-101',
        description: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      }),
    });

    const service = new ClassesService(
      classesRepo,
      coursesService,
      makeMembershipsService(),
    );
    const created = await service.create(managerTenant, {
      courseId: 'course-a',
      name: '  Morning Cohort  ',
      term: ' 2026.2 ',
      description: '  Main section  ',
    });

    expect(classesRepo.create).toHaveBeenCalledWith({
      institutionId: 'inst-a',
      courseId: 'course-a',
      name: 'Morning Cohort',
      term: '2026.2',
      description: 'Main section',
    });
    expect(created.courseTitle).toBe('Calculus I');
  });

  it('filters list queries by role', async () => {
    const classesRepo = makeClassesRepo();
    const service = new ClassesService(
      classesRepo,
      makeCoursesService(),
      makeMembershipsService(),
    );

    await service.list(managerTenant, 'course-a');
    expect(classesRepo.listByInstitution).toHaveBeenCalledWith(
      'inst-a',
      'course-a',
    );

    await service.list(teacherTenant, 'course-a');
    expect(classesRepo.listAssignedToTeacher).toHaveBeenCalledWith(
      'inst-a',
      'user-tch',
      'course-a',
    );

    await service.list(studentTenant);
    expect(classesRepo.listEnrolledForStudent).toHaveBeenCalledWith(
      'inst-a',
      'user-stu',
      undefined,
    );
  });

  it('denies unassigned teachers and unenrolled students on findById', async () => {
    const classesRepo = makeClassesRepo({
      findByIdInInstitution: vi.fn().mockResolvedValue(sampleClass),
      isTeacherAssigned: vi.fn().mockResolvedValue(false),
      isStudentEnrolled: vi.fn().mockResolvedValue(false),
    });

    const service = new ClassesService(
      classesRepo,
      makeCoursesService(),
      makeMembershipsService(),
    );

    await expect(
      service.findById(teacherTenant, 'class-1'),
    ).rejects.toBeInstanceOf(ForbiddenAccessError);
    await expect(
      service.findById(studentTenant, 'class-1'),
    ).rejects.toBeInstanceOf(ForbiddenAccessError);
    await expect(
      service.update(managerTenant, 'class-1', {}),
    ).rejects.toBeInstanceOf(DomainValidationError);
  });

  it('validates same-institution TEACHER membership and handles duplicate teacher assignment', async () => {
    const classesRepo = makeClassesRepo({
      findByIdInInstitution: vi.fn().mockResolvedValue(sampleClass),
      assignTeacher: vi
        .fn()
        .mockResolvedValueOnce({
          id: 'ct-1',
          institutionId: 'inst-a',
          classId: 'class-1',
          userId: 'user-tch',
          email: 'teacher@alpha.edu',
          fullName: 'Arthur Teacher',
          createdAt: now,
        })
        .mockRejectedValueOnce(
          new ConflictError('Teacher is already assigned to this class'),
        ),
    });

    const membershipsService = makeMembershipsService({
      findByUserInInstitution: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id: 'mem-stu',
          institutionId: 'inst-a',
          userId: 'user-stu',
          email: 'student@alpha.edu',
          fullName: 'Amelia Student',
          role: 'STUDENT',
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        })
        .mockResolvedValue({
          id: 'mem-tch',
          institutionId: 'inst-a',
          userId: 'user-tch',
          email: 'teacher@alpha.edu',
          fullName: 'Arthur Teacher',
          role: 'TEACHER',
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        }),
    });

    const service = new ClassesService(
      classesRepo,
      makeCoursesService(),
      membershipsService,
    );

    await expect(
      service.assignTeacher(managerTenant, 'class-1', 'user-other-inst'),
    ).rejects.toBeInstanceOf(DomainValidationError);

    await expect(
      service.assignTeacher(managerTenant, 'class-1', 'user-stu'),
    ).rejects.toBeInstanceOf(DomainValidationError);

    const assigned = await service.assignTeacher(
      managerTenant,
      'class-1',
      'user-tch',
    );
    expect(assigned.userId).toBe('user-tch');

    await expect(
      service.assignTeacher(managerTenant, 'class-1', 'user-tch'),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('allows assigned teacher to enroll same-institution STUDENT and denies unassigned teacher', async () => {
    const classesRepo = makeClassesRepo({
      findByIdInInstitution: vi.fn().mockResolvedValue(sampleClass),
      isTeacherAssigned: vi
        .fn()
        .mockResolvedValueOnce(false)
        .mockResolvedValueOnce(true),
      enrollStudent: vi.fn().mockResolvedValueOnce({
        id: 'ce-1',
        institutionId: 'inst-a',
        classId: 'class-1',
        userId: 'user-stu',
        email: 'student@alpha.edu',
        fullName: 'Amelia Student',
        createdAt: now,
      }),
    });

    const membershipsService = makeMembershipsService({
      findByUserInInstitution: vi.fn().mockResolvedValueOnce({
        id: 'mem-stu',
        institutionId: 'inst-a',
        userId: 'user-stu',
        email: 'student@alpha.edu',
        fullName: 'Amelia Student',
        role: 'STUDENT',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      }),
    });

    const service = new ClassesService(
      classesRepo,
      makeCoursesService(),
      membershipsService,
    );

    await expect(
      service.enrollStudent(teacherTenant, 'class-1', 'user-stu'),
    ).rejects.toBeInstanceOf(ForbiddenAccessError);

    const enrolled = await service.enrollStudent(
      teacherTenant,
      'class-1',
      'user-stu',
    );
    expect(enrolled.userId).toBe('user-stu');
  });
});
