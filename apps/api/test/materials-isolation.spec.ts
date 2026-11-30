import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { InstitutionRole, UserMembershipSummary } from '@repo/api';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module';
import type {
  ClassRosterMember,
  ClassWithCourse,
} from '../src/modules/classes/domain/class.entity';
import {
  CLASSES_REPOSITORY,
  type ClassesRepositoryPort,
} from '../src/modules/classes/domain/classes.repository.port';
import {
  COURSES_REPOSITORY,
  type CoursesRepositoryPort,
} from '../src/modules/courses/courses.repository';
import {
  INSTITUTIONS_REPOSITORY,
  type InstitutionsRepositoryPort,
} from '../src/modules/institutions/institutions.repository';
import {
  LESSONS_REPOSITORY,
  type LessonsRepositoryPort,
} from '../src/modules/lessons/lessons.repository';
import {
  MATERIALS_REPOSITORY,
  type MaterialsRepositoryPort,
} from '../src/modules/materials/domain/materials.repository.port';
import type { MembershipWithUser } from '../src/modules/memberships/domain/membership.entity';
import {
  MEMBERSHIPS_REPOSITORY,
  type MembershipsRepositoryPort,
} from '../src/modules/memberships/domain/memberships.repository.port';
import {
  USERS_REPOSITORY,
  type UsersRepositoryPort,
} from '../src/modules/users/users.repository';
import type { AuthenticatedClerkUser } from '../src/shared/auth/auth.types';
import { ClerkTokenVerifier } from '../src/shared/auth/clerk-token-verifier.service';
import { loadEnv } from '../src/shared/config/env';
import type {
  CourseRecord,
  InstitutionRecord,
  LessonRecord,
  MaterialRecord,
  UserRecord,
} from '../src/shared/database/schema';
import { UnauthorizedAccessError } from '../src/shared/domain/domain-error';
import { configureApp } from '../src/shared/http/configure-app';
import {
  TENANT_MEMBERSHIP_RESOLVER,
  type TenantMembershipResolverPort,
} from '../src/shared/tenancy/tenant-membership.resolver';

function createMaterialsTestHarness() {
  const now = new Date('2026-11-30T10:00:00.000Z');
  let seq = 0;
  const nextId = (prefix: string) => {
    seq += 1;
    return `${prefix}-${seq}`;
  };

  const institutions = new Map<string, InstitutionRecord>([
    [
      'inst-a',
      {
        id: 'inst-a',
        name: 'Alpha Academy',
        slug: 'alpha-academy',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'inst-b',
      {
        id: 'inst-b',
        name: 'Beta Institute',
        slug: 'beta-institute',
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const users = new Map<string, UserRecord>([
    [
      'user-teacher-a',
      {
        id: 'user-teacher-a',
        clerkUserId: 'clerk-teacher-a',
        email: 'teacher@alpha.edu',
        fullName: 'Teacher Alpha',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'user-unassigned-teacher-a',
      {
        id: 'user-unassigned-teacher-a',
        clerkUserId: 'clerk-unassigned-teacher-a',
        email: 'other-teacher@alpha.edu',
        fullName: 'Other Teacher',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'user-student-a',
      {
        id: 'user-student-a',
        clerkUserId: 'clerk-student-a',
        email: 'student@alpha.edu',
        fullName: 'Student Alpha',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'user-unenrolled-student-a',
      {
        id: 'user-unenrolled-student-a',
        clerkUserId: 'clerk-unenrolled-student-a',
        email: 'unenrolled@alpha.edu',
        fullName: 'Unenrolled Student',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'user-manager-b',
      {
        id: 'user-manager-b',
        clerkUserId: 'clerk-manager-b',
        email: 'manager@beta.edu',
        fullName: 'Manager Beta',
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const memberships = new Map<string, MembershipWithUser>([
    [
      'mem-ta',
      {
        id: 'mem-ta',
        institutionId: 'inst-a',
        userId: 'user-teacher-a',
        role: 'TEACHER',
        email: 'teacher@alpha.edu',
        fullName: 'Teacher Alpha',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'mem-uta',
      {
        id: 'mem-uta',
        institutionId: 'inst-a',
        userId: 'user-unassigned-teacher-a',
        role: 'TEACHER',
        email: 'other-teacher@alpha.edu',
        fullName: 'Other Teacher',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'mem-sa',
      {
        id: 'mem-sa',
        institutionId: 'inst-a',
        userId: 'user-student-a',
        role: 'STUDENT',
        email: 'student@alpha.edu',
        fullName: 'Student Alpha',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'mem-usa',
      {
        id: 'mem-usa',
        institutionId: 'inst-a',
        userId: 'user-unenrolled-student-a',
        role: 'STUDENT',
        email: 'unenrolled@alpha.edu',
        fullName: 'Unenrolled Student',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'mem-mb',
      {
        id: 'mem-mb',
        institutionId: 'inst-b',
        userId: 'user-manager-b',
        role: 'MANAGER',
        email: 'manager@beta.edu',
        fullName: 'Manager Beta',
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const courses = new Map<string, CourseRecord>([
    [
      'course-a',
      {
        id: 'course-a',
        institutionId: 'inst-a',
        title: 'Physics 101',
        code: 'PHY-101',
        description: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const classes = new Map<
    string,
    Omit<ClassWithCourse, 'courseTitle' | 'courseCode'>
  >([
    [
      'class-a',
      {
        id: 'class-a',
        institutionId: 'inst-a',
        courseId: 'course-a',
        name: 'Fall Cohort',
        term: '2026-Q3',
        description: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const lessons = new Map<string, LessonRecord>([
    [
      'lesson-pub',
      {
        id: 'lesson-pub',
        institutionId: 'inst-a',
        classId: 'class-a',
        title: 'Kinematics',
        summary: 'Motion basics',
        position: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'lesson-draft',
      {
        id: 'lesson-draft',
        institutionId: 'inst-a',
        classId: 'class-a',
        title: 'Draft Lesson',
        summary: null,
        position: 1,
        isPublished: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const materials = new Map<string, MaterialRecord>();

  const tokens = new Map<string, AuthenticatedClerkUser>(
    Array.from(users.values()).map((user) => [
      `token-${user.id}`,
      {
        clerkUserId: user.clerkUserId,
        email: user.email,
        fullName: user.fullName,
      },
    ]),
  );

  const clerkTokenVerifier = {
    verifyBearerToken: async (token: string) => {
      const resolved = tokens.get(token);
      if (!resolved) {
        throw new UnauthorizedAccessError('Invalid token');
      }
      return resolved;
    },
  };

  const usersRepository: UsersRepositoryPort = {
    findById: async (id) => users.get(id) ?? null,
    findByClerkUserId: async (clerkUserId) =>
      Array.from(users.values()).find((u) => u.clerkUserId === clerkUserId) ??
      null,
    findByEmail: async (email) =>
      Array.from(users.values()).find((u) => u.email === email) ?? null,
    upsertFromClerk: async (input) => {
      const existing = Array.from(users.values()).find(
        (u) => u.clerkUserId === input.clerkUserId,
      );
      if (existing) {
        return existing;
      }
      const created: UserRecord = {
        id: nextId('user'),
        clerkUserId: input.clerkUserId,
        email: input.email,
        fullName: input.fullName,
        createdAt: now,
        updatedAt: now,
      };
      users.set(created.id, created);
      return created;
    },
    createPlaceholderUser: async (input) => {
      const created: UserRecord = {
        id: nextId('user'),
        clerkUserId: input.clerkUserId,
        email: input.email,
        fullName: input.fullName,
        createdAt: now,
        updatedAt: now,
      };
      users.set(created.id, created);
      return created;
    },
    listMembershipsForUser: async (userId): Promise<UserMembershipSummary[]> =>
      Array.from(memberships.values())
        .filter((m) => m.userId === userId)
        .map((m) => {
          const inst = institutions.get(m.institutionId)!;
          return {
            id: m.id,
            institutionId: inst.id,
            institutionName: inst.name,
            institutionSlug: inst.slug,
            role: m.role,
          };
        }),
  };

  const tenantMembershipResolver: TenantMembershipResolverPort = {
    findMembership: async (authUser, institutionId) => {
      const user = Array.from(users.values()).find(
        (u) => u.clerkUserId === authUser.clerkUserId,
      );
      if (!user) {
        return null;
      }
      const match = Array.from(memberships.values()).find(
        (m) => m.institutionId === institutionId && m.userId === user.id,
      );
      if (!match) {
        return null;
      }
      return {
        institutionId: match.institutionId,
        userId: match.userId,
        clerkUserId: authUser.clerkUserId,
        role: match.role as InstitutionRole,
      };
    },
  };

  const institutionsRepository: InstitutionsRepositoryPort = {
    findById: async (id) => institutions.get(id) ?? null,
    findBySlug: async (slug) =>
      Array.from(institutions.values()).find((i) => i.slug === slug) ?? null,
    createWithManager: async () => {
      throw new Error('Not used');
    },
    updateById: async () => null,
  };

  const membershipsRepository: MembershipsRepositoryPort = {
    listByInstitution: async () => [],
    findByIdInInstitution: async () => null,
    findByInstitutionAndUser: async () => null,
    countByInstitutionAndRole: async () => 1,
    createMembership: async () => {
      throw new Error('Not used');
    },
    updateRoleInInstitution: async () => null,
    deleteInInstitution: async () => false,
  };

  const coursesRepository: CoursesRepositoryPort = {
    listByInstitution: async () => Array.from(courses.values()),
    findByIdInInstitution: async (institutionId, id) => {
      const course = courses.get(id);
      return course && course.institutionId === institutionId ? course : null;
    },
    create: async () => {
      throw new Error('Not used');
    },
    updateInInstitution: async () => null,
    deleteInInstitution: async () => false,
  };

  const classesRepository: ClassesRepositoryPort = {
    listByInstitution: async () => [],
    listAssignedToTeacher: async () => [],
    listEnrolledByStudent: async () => [],
    findByIdInInstitution: async (institutionId, id) => {
      const item = classes.get(id);
      if (!item || item.institutionId !== institutionId) {
        return null;
      }
      const course = courses.get(item.courseId)!;
      return {
        ...item,
        courseTitle: course.title,
        courseCode: course.code,
      };
    },
    create: async () => {
      throw new Error('Not used');
    },
    updateInInstitution: async () => null,
    deleteInInstitution: async () => false,
    isTeacherAssigned: async (institutionId, classId, userId) =>
      institutionId === 'inst-a' &&
      classId === 'class-a' &&
      userId === 'user-teacher-a',
    isStudentEnrolled: async (institutionId, classId, userId) =>
      institutionId === 'inst-a' &&
      classId === 'class-a' &&
      userId === 'user-student-a',
    listTeachers: async (): Promise<ClassRosterMember[]> => [],
    assignTeacher: async () => {
      throw new Error('Not used');
    },
    unassignTeacher: async () => false,
    listEnrollments: async (): Promise<ClassRosterMember[]> => [],
    enrollStudent: async () => {
      throw new Error('Not used');
    },
    unenrollStudent: async () => false,
  };

  const lessonsRepository: LessonsRepositoryPort = {
    listByClassInInstitution: async (institutionId, classId, options) =>
      Array.from(lessons.values())
        .filter(
          (l) =>
            l.institutionId === institutionId &&
            l.classId === classId &&
            (!options?.publishedOnly || l.isPublished),
        )
        .sort((a, b) => a.position - b.position),
    findByIdInInstitution: async (institutionId, lessonId) => {
      const lesson = lessons.get(lessonId);
      return lesson && lesson.institutionId === institutionId ? lesson : null;
    },
    createInClass: async () => {
      throw new Error('Not used');
    },
    updateInInstitution: async () => null,
    deleteInInstitution: async () => false,
    reorderInClass: async () => [],
  };

  const materialsRepository: MaterialsRepositoryPort = {
    listByLessonInInstitution: async (institutionId, lessonId) =>
      Array.from(materials.values())
        .filter(
          (m) => m.institutionId === institutionId && m.lessonId === lessonId,
        )
        .sort((a, b) => a.position - b.position),
    findByIdInInstitution: async (institutionId, materialId) => {
      const m = materials.get(materialId);
      return m && m.institutionId === institutionId ? m : null;
    },
    createInLesson: async (input) => {
      const existing = Array.from(materials.values()).filter(
        (m) =>
          m.institutionId === input.institutionId &&
          m.lessonId === input.lessonId,
      );
      const created: MaterialRecord = {
        id: nextId('mat'),
        institutionId: input.institutionId,
        lessonId: input.lessonId,
        type: input.type,
        title: input.title,
        contentMarkdown: input.contentMarkdown,
        externalUrl: input.externalUrl,
        youtubeVideoId: input.youtubeVideoId,
        position: existing.length,
        createdAt: now,
        updatedAt: now,
      };
      materials.set(created.id, created);
      return created;
    },
    updateInInstitution: async (institutionId, materialId, input) => {
      const existing = materials.get(materialId);
      if (!existing || existing.institutionId !== institutionId) {
        return null;
      }
      const updated: MaterialRecord = {
        ...existing,
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.contentMarkdown !== undefined
          ? { contentMarkdown: input.contentMarkdown }
          : {}),
        ...(input.externalUrl !== undefined
          ? { externalUrl: input.externalUrl }
          : {}),
        ...(input.youtubeVideoId !== undefined
          ? { youtubeVideoId: input.youtubeVideoId }
          : {}),
        updatedAt: new Date(),
      };
      materials.set(materialId, updated);
      return updated;
    },
    deleteInInstitution: async (institutionId, materialId) => {
      const existing = materials.get(materialId);
      if (!existing || existing.institutionId !== institutionId) {
        return false;
      }
      materials.delete(materialId);
      const remaining = Array.from(materials.values())
        .filter(
          (m) =>
            m.institutionId === institutionId &&
            m.lessonId === existing.lessonId,
        )
        .sort((a, b) => a.position - b.position);
      remaining.forEach((item, index) => {
        item.position = index;
      });
      return true;
    },
    reorderInLesson: async (institutionId, lessonId, materialIds) => {
      materialIds.forEach((id, index) => {
        const item = materials.get(id);
        if (
          item &&
          item.institutionId === institutionId &&
          item.lessonId === lessonId
        ) {
          item.position = index;
        }
      });
      return Array.from(materials.values())
        .filter(
          (m) => m.institutionId === institutionId && m.lessonId === lessonId,
        )
        .sort((a, b) => a.position - b.position);
    },
  };

  return {
    clerkTokenVerifier,
    usersRepository,
    tenantMembershipResolver,
    institutionsRepository,
    membershipsRepository,
    coursesRepository,
    classesRepository,
    lessonsRepository,
    materialsRepository,
  };
}

describe('Materials API RBAC, validation & cross-tenant isolation', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const harness = createMaterialsTestHarness();
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ClerkTokenVerifier)
      .useValue(harness.clerkTokenVerifier)
      .overrideProvider(USERS_REPOSITORY)
      .useValue(harness.usersRepository)
      .overrideProvider(TENANT_MEMBERSHIP_RESOLVER)
      .useValue(harness.tenantMembershipResolver)
      .overrideProvider(INSTITUTIONS_REPOSITORY)
      .useValue(harness.institutionsRepository)
      .overrideProvider(MEMBERSHIPS_REPOSITORY)
      .useValue(harness.membershipsRepository)
      .overrideProvider(COURSES_REPOSITORY)
      .useValue(harness.coursesRepository)
      .overrideProvider(CLASSES_REPOSITORY)
      .useValue(harness.classesRepository)
      .overrideProvider(LESSONS_REPOSITORY)
      .useValue(harness.lessonsRepository)
      .overrideProvider(MATERIALS_REPOSITORY)
      .useValue(harness.materialsRepository)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, loadEnv({ NODE_ENV: 'test' }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('enforces validation, ordering, RBAC, and tenant isolation across all material types', async () => {
    const teacherHeaders = {
      authorization: 'Bearer token-user-teacher-a',
      'x-institution-id': 'inst-a',
    };
    const unassignedTeacherHeaders = {
      authorization: 'Bearer token-user-unassigned-teacher-a',
      'x-institution-id': 'inst-a',
    };
    const studentHeaders = {
      authorization: 'Bearer token-user-student-a',
      'x-institution-id': 'inst-a',
    };
    const unenrolledStudentHeaders = {
      authorization: 'Bearer token-user-unenrolled-student-a',
      'x-institution-id': 'inst-a',
    };
    const tenantBHeaders = {
      authorization: 'Bearer token-user-manager-b',
      'x-institution-id': 'inst-b',
    };

    // 1. Rejects unsafe external link scheme with 400
    await request(app.getHttpServer())
      .post('/lessons/lesson-pub/materials')
      .set(teacherHeaders)
      .send({
        type: 'EXTERNAL_LINK',
        title: 'Bad Link',
        externalUrl: 'javascript:alert(1)',
      })
      .expect(400);

    // 2. Rejects mismatched fields with 400
    await request(app.getHttpServer())
      .post('/lessons/lesson-pub/materials')
      .set(teacherHeaders)
      .send({
        type: 'MARKDOWN',
        title: 'Mismatched',
        contentMarkdown: '# Hello',
        youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
      })
      .expect(400);

    // 3. Assigned teacher creates MARKDOWN, YOUTUBE, and EXTERNAL_LINK materials
    const mdRes = await request(app.getHttpServer())
      .post('/lessons/lesson-pub/materials')
      .set(teacherHeaders)
      .send({
        type: 'MARKDOWN',
        title: 'Lecture Notes',
        contentMarkdown: '# Kinematics\n\nVelocity is displacement over time.',
      })
      .expect(201);

    const ytRes = await request(app.getHttpServer())
      .post('/lessons/lesson-pub/materials')
      .set(teacherHeaders)
      .send({
        type: 'YOUTUBE',
        title: 'Demo Video',
        youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
      })
      .expect(201);

    expect(ytRes.body.youtubeVideoId).toBe('dQw4w9WgXcQ');

    const linkRes = await request(app.getHttpServer())
      .post('/lessons/lesson-pub/materials')
      .set(teacherHeaders)
      .send({
        type: 'EXTERNAL_LINK',
        title: 'Further Reading',
        externalUrl: 'https://physics.example.org/kinematics',
      })
      .expect(201);

    // 4. Reorder materials atomically
    const reorderRes = await request(app.getHttpServer())
      .patch('/lessons/lesson-pub/materials/reorder')
      .set(teacherHeaders)
      .send({
        materialIds: [linkRes.body.id, mdRes.body.id, ytRes.body.id],
      })
      .expect(200);

    expect(
      (reorderRes.body as Array<{ id: string }>).map((item) => item.id),
    ).toEqual([linkRes.body.id, mdRes.body.id, ytRes.body.id]);

    // 5. Enrolled student can read published lesson materials, cannot mutate
    const studentList = await request(app.getHttpServer())
      .get('/lessons/lesson-pub/materials')
      .set(studentHeaders)
      .expect(200);

    expect(studentList.body).toHaveLength(3);

    await request(app.getHttpServer())
      .post('/lessons/lesson-pub/materials')
      .set(studentHeaders)
      .send({
        type: 'MARKDOWN',
        title: 'Student Attempt',
        contentMarkdown: 'Nope',
      })
      .expect(403);

    // 6. Enrolled student cannot see draft lesson materials
    await request(app.getHttpServer())
      .get('/lessons/lesson-draft/materials')
      .set(studentHeaders)
      .expect(404);

    // 7. Unassigned teacher and unenrolled student denied
    await request(app.getHttpServer())
      .post('/lessons/lesson-pub/materials')
      .set(unassignedTeacherHeaders)
      .send({
        type: 'MARKDOWN',
        title: 'Unauthorized Teacher',
        contentMarkdown: 'Nope',
      })
      .expect(403);

    await request(app.getHttpServer())
      .get('/lessons/lesson-pub/materials')
      .set(unenrolledStudentHeaders)
      .expect(403);

    // 8. Cross-tenant actor gets 404 without leaking existence
    await request(app.getHttpServer())
      .get('/lessons/lesson-pub/materials')
      .set(tenantBHeaders)
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/materials/${mdRes.body.id}`)
      .set(tenantBHeaders)
      .expect(404);

    // 9. Assigned teacher deletes one material cleanly
    await request(app.getHttpServer())
      .delete(`/materials/${linkRes.body.id}`)
      .set(teacherHeaders)
      .expect(204);
  });
});
