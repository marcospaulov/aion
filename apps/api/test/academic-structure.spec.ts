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
  UserRecord,
} from '../src/shared/database/schema';
import {
  ConflictError,
  UnauthorizedAccessError,
} from '../src/shared/domain/domain-error';
import { configureApp } from '../src/shared/http/configure-app';
import {
  TENANT_MEMBERSHIP_RESOLVER,
  type TenantMembershipResolverPort,
} from '../src/shared/tenancy/tenant-membership.resolver';

interface InMemoryAcademicStore {
  institutions: Map<string, InstitutionRecord>;
  users: Map<string, UserRecord>;
  memberships: Map<string, MembershipWithUser>;
  courses: Map<string, CourseRecord>;
  classes: Map<string, Omit<ClassWithCourse, 'courseTitle' | 'courseCode'>>;
  classTeachers: Map<string, ClassRosterMember>;
  classEnrollments: Map<string, ClassRosterMember>;
  lessons: Map<string, LessonRecord>;
}

function createAcademicTestHarness() {
  const now = new Date('2026-11-30T10:00:00.000Z');
  let seq = 0;
  const nextId = (prefix: string) => {
    seq += 1;
    return `${prefix}-${seq}`;
  };

  const store: InMemoryAcademicStore = {
    institutions: new Map([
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
    ]),
    users: new Map(),
    memberships: new Map(),
    courses: new Map(),
    classes: new Map(),
    classTeachers: new Map(),
    classEnrollments: new Map(),
    lessons: new Map(),
  };

  const tokenIdentities: Record<string, AuthenticatedClerkUser> = {
    'token-manager-a': {
      clerkUserId: 'clerk-a-mgr',
      email: 'manager@alpha.edu',
      fullName: 'Alpha Manager',
    },
    'token-teacher-a': {
      clerkUserId: 'clerk-a-tch',
      email: 'teacher@alpha.edu',
      fullName: 'Alpha Teacher',
    },
    'token-teacher-a2': {
      clerkUserId: 'clerk-a-tch2',
      email: 'teacher2@alpha.edu',
      fullName: 'Alpha Unassigned Teacher',
    },
    'token-student-a': {
      clerkUserId: 'clerk-a-stu',
      email: 'student@alpha.edu',
      fullName: 'Alpha Student',
    },
    'token-student-a2': {
      clerkUserId: 'clerk-a-stu2',
      email: 'student2@alpha.edu',
      fullName: 'Alpha Unenrolled Student',
    },
    'token-manager-b': {
      clerkUserId: 'clerk-b-mgr',
      email: 'manager@beta.edu',
      fullName: 'Beta Manager',
    },
    'token-teacher-b': {
      clerkUserId: 'clerk-b-tch',
      email: 'teacher@beta.edu',
      fullName: 'Beta Teacher',
    },
    'token-student-b': {
      clerkUserId: 'clerk-b-stu',
      email: 'student@beta.edu',
      fullName: 'Beta Student',
    },
  };

  const seedActor = (
    id: string,
    institutionId: string,
    identity: AuthenticatedClerkUser,
    role: InstitutionRole,
    membershipId: string,
  ) => {
    const user: UserRecord = {
      id,
      clerkUserId: identity.clerkUserId,
      email: identity.email,
      fullName: identity.fullName,
      createdAt: now,
      updatedAt: now,
    };
    store.users.set(user.id, user);
    store.memberships.set(membershipId, {
      id: membershipId,
      institutionId,
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role,
      createdAt: now,
      updatedAt: now,
    });
  };

  seedActor(
    'user-a-mgr',
    'inst-a',
    tokenIdentities['token-manager-a']!,
    'MANAGER',
    'mem-a-mgr',
  );
  seedActor(
    'user-a-tch',
    'inst-a',
    tokenIdentities['token-teacher-a']!,
    'TEACHER',
    'mem-a-tch',
  );
  seedActor(
    'user-a-tch2',
    'inst-a',
    tokenIdentities['token-teacher-a2']!,
    'TEACHER',
    'mem-a-tch2',
  );
  seedActor(
    'user-a-stu',
    'inst-a',
    tokenIdentities['token-student-a']!,
    'STUDENT',
    'mem-a-stu',
  );
  seedActor(
    'user-a-stu2',
    'inst-a',
    tokenIdentities['token-student-a2']!,
    'STUDENT',
    'mem-a-stu2',
  );
  seedActor(
    'user-b-mgr',
    'inst-b',
    tokenIdentities['token-manager-b']!,
    'MANAGER',
    'mem-b-mgr',
  );
  seedActor(
    'user-b-tch',
    'inst-b',
    tokenIdentities['token-teacher-b']!,
    'TEACHER',
    'mem-b-tch',
  );
  seedActor(
    'user-b-stu',
    'inst-b',
    tokenIdentities['token-student-b']!,
    'STUDENT',
    'mem-b-stu',
  );

  const usersRepo: UsersRepositoryPort = {
    async findByClerkUserId(clerkUserId) {
      return (
        [...store.users.values()].find((u) => u.clerkUserId === clerkUserId) ??
        null
      );
    },
    async findByEmail(email) {
      const normalized = email.trim().toLowerCase();
      return (
        [...store.users.values()].find((u) => u.email === normalized) ?? null
      );
    },
    async findById(id) {
      return store.users.get(id) ?? null;
    },
    async upsertFromClerkIdentity(identity) {
      const existing = await this.findByClerkUserId(identity.clerkUserId);
      if (existing) {
        return existing;
      }
      const created: UserRecord = {
        id: nextId('user'),
        clerkUserId: identity.clerkUserId,
        email: identity.email.toLowerCase(),
        fullName: identity.fullName,
        createdAt: now,
        updatedAt: now,
      };
      store.users.set(created.id, created);
      return created;
    },
    async createPendingUser(email, fullName) {
      const created: UserRecord = {
        id: nextId('user'),
        clerkUserId: `pending:${nextId('clerk')}`,
        email: email.toLowerCase(),
        fullName,
        createdAt: now,
        updatedAt: now,
      };
      store.users.set(created.id, created);
      return created;
    },
    async findMembershipsForUser(userId): Promise<UserMembershipSummary[]> {
      return [...store.memberships.values()]
        .filter((m) => m.userId === userId)
        .map((m) => {
          const inst = store.institutions.get(m.institutionId)!;
          return {
            id: m.id,
            institutionId: inst.id,
            institutionName: inst.name,
            institutionSlug: inst.slug,
            role: m.role,
          };
        });
    },
  };

  const membershipResolver: TenantMembershipResolverPort = {
    async findMembership(authUser, institutionId) {
      const user = await usersRepo.upsertFromClerkIdentity(authUser);
      const membership = [...store.memberships.values()].find(
        (m) => m.institutionId === institutionId && m.userId === user.id,
      );
      if (!membership) {
        return null;
      }
      return {
        institutionId: membership.institutionId,
        userId: membership.userId,
        clerkUserId: authUser.clerkUserId,
        role: membership.role,
      };
    },
  };

  const institutionsRepo: InstitutionsRepositoryPort = {
    async findById(id) {
      return store.institutions.get(id) ?? null;
    },
    async findBySlug(slug) {
      return (
        [...store.institutions.values()].find((i) => i.slug === slug) ?? null
      );
    },
    async createWithManager({ name, slug, creatorUserId }) {
      const user = await usersRepo.findById(creatorUserId);
      const inst: InstitutionRecord = {
        id: nextId('inst'),
        name,
        slug,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.institutions.set(inst.id, inst);
      const memId = nextId('mem');
      store.memberships.set(memId, {
        id: memId,
        institutionId: inst.id,
        userId: creatorUserId,
        email: user?.email ?? '',
        fullName: user?.fullName ?? '',
        role: 'MANAGER',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return inst;
    },
    async updateById(id, { name, slug }) {
      const existing = store.institutions.get(id);
      if (!existing) {
        return null;
      }
      const updated: InstitutionRecord = {
        ...existing,
        ...(name !== undefined ? { name } : {}),
        ...(slug !== undefined ? { slug } : {}),
        updatedAt: new Date(),
      };
      store.institutions.set(id, updated);
      return updated;
    },
  };

  const membershipsRepo: MembershipsRepositoryPort = {
    async listByInstitution(institutionId) {
      return [...store.memberships.values()].filter(
        (m) => m.institutionId === institutionId,
      );
    },
    async findByIdInInstitution(institutionId, membershipId) {
      const found = store.memberships.get(membershipId);
      return found && found.institutionId === institutionId ? found : null;
    },
    async findByUserInInstitution(institutionId, userId) {
      return (
        [...store.memberships.values()].find(
          (m) => m.institutionId === institutionId && m.userId === userId,
        ) ?? null
      );
    },
    async countManagers(institutionId) {
      return [...store.memberships.values()].filter(
        (m) => m.institutionId === institutionId && m.role === 'MANAGER',
      ).length;
    },
    async create({ institutionId, userId, role }) {
      const user = store.users.get(userId)!;
      const id = nextId('mem');
      const record: MembershipWithUser = {
        id,
        institutionId,
        userId,
        email: user.email,
        fullName: user.fullName,
        role,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.memberships.set(id, record);
      return record;
    },
    async updateRole({ institutionId, membershipId, role }) {
      const existing = await this.findByIdInInstitution(
        institutionId,
        membershipId,
      );
      if (!existing) {
        return null;
      }
      const updated = { ...existing, role, updatedAt: new Date() };
      store.memberships.set(membershipId, updated);
      return updated;
    },
    async deleteInInstitution(institutionId, membershipId) {
      const existing = await this.findByIdInInstitution(
        institutionId,
        membershipId,
      );
      if (!existing) {
        return false;
      }
      return store.memberships.delete(membershipId);
    },
  };

  const coursesRepo: CoursesRepositoryPort = {
    async listByInstitution(institutionId) {
      return [...store.courses.values()].filter(
        (c) => c.institutionId === institutionId,
      );
    },
    async findByIdInInstitution(institutionId, courseId) {
      const found = store.courses.get(courseId);
      return found && found.institutionId === institutionId ? found : null;
    },
    async create(input) {
      if (
        input.code !== null &&
        [...store.courses.values()].some(
          (c) =>
            c.institutionId === input.institutionId && c.code === input.code,
        )
      ) {
        throw new ConflictError(
          'Course code is already in use in this institution',
        );
      }
      const id = nextId('course');
      const record: CourseRecord = {
        id,
        institutionId: input.institutionId,
        title: input.title,
        code: input.code,
        description: input.description,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.courses.set(id, record);
      return record;
    },
    async updateInInstitution(institutionId, courseId, input) {
      const existing = await this.findByIdInInstitution(
        institutionId,
        courseId,
      );
      if (!existing) {
        return null;
      }
      const updated: CourseRecord = {
        ...existing,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        updatedAt: new Date(),
      };
      store.courses.set(courseId, updated);
      return updated;
    },
    async deleteInInstitution(institutionId, courseId) {
      const existing = await this.findByIdInInstitution(
        institutionId,
        courseId,
      );
      if (!existing) {
        return false;
      }
      return store.courses.delete(courseId);
    },
  };

  const hydrateClass = (
    raw: Omit<ClassWithCourse, 'courseTitle' | 'courseCode'>,
  ): ClassWithCourse => {
    const course = store.courses.get(raw.courseId)!;
    return {
      ...raw,
      courseTitle: course.title,
      courseCode: course.code,
    };
  };

  const classesRepo: ClassesRepositoryPort = {
    async listByInstitution(institutionId, courseId) {
      return [...store.classes.values()]
        .filter(
          (c) =>
            c.institutionId === institutionId &&
            (!courseId || c.courseId === courseId),
        )
        .map(hydrateClass);
    },
    async listAssignedToTeacher(institutionId, userId, courseId) {
      const assignedClassIds = new Set(
        [...store.classTeachers.values()]
          .filter(
            (ct) => ct.institutionId === institutionId && ct.userId === userId,
          )
          .map((ct) => ct.classId),
      );
      return [...store.classes.values()]
        .filter(
          (c) =>
            c.institutionId === institutionId &&
            assignedClassIds.has(c.id) &&
            (!courseId || c.courseId === courseId),
        )
        .map(hydrateClass);
    },
    async listEnrolledForStudent(institutionId, userId, courseId) {
      const enrolledClassIds = new Set(
        [...store.classEnrollments.values()]
          .filter(
            (ce) => ce.institutionId === institutionId && ce.userId === userId,
          )
          .map((ce) => ce.classId),
      );
      return [...store.classes.values()]
        .filter(
          (c) =>
            c.institutionId === institutionId &&
            enrolledClassIds.has(c.id) &&
            (!courseId || c.courseId === courseId),
        )
        .map(hydrateClass);
    },
    async findByIdInInstitution(institutionId, classId) {
      const found = store.classes.get(classId);
      return found && found.institutionId === institutionId
        ? hydrateClass(found)
        : null;
    },
    async create(input) {
      const id = nextId('class');
      const record: Omit<ClassWithCourse, 'courseTitle' | 'courseCode'> = {
        id,
        institutionId: input.institutionId,
        courseId: input.courseId,
        name: input.name,
        term: input.term,
        description: input.description,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.classes.set(id, record);
      return hydrateClass(record);
    },
    async updateInInstitution(institutionId, classId, input) {
      const existing = store.classes.get(classId);
      if (!existing || existing.institutionId !== institutionId) {
        return null;
      }
      const updated = {
        ...existing,
        ...(input.courseId !== undefined ? { courseId: input.courseId } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.term !== undefined ? { term: input.term } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        updatedAt: new Date(),
      };
      store.classes.set(classId, updated);
      return hydrateClass(updated);
    },
    async deleteInInstitution(institutionId, classId) {
      const existing = store.classes.get(classId);
      if (!existing || existing.institutionId !== institutionId) {
        return false;
      }
      return store.classes.delete(classId);
    },
    async isTeacherAssigned(institutionId, classId, userId) {
      return [...store.classTeachers.values()].some(
        (ct) =>
          ct.institutionId === institutionId &&
          ct.classId === classId &&
          ct.userId === userId,
      );
    },
    async isStudentEnrolled(institutionId, classId, userId) {
      return [...store.classEnrollments.values()].some(
        (ce) =>
          ce.institutionId === institutionId &&
          ce.classId === classId &&
          ce.userId === userId,
      );
    },
    async listTeachers(institutionId, classId) {
      return [...store.classTeachers.values()].filter(
        (ct) => ct.institutionId === institutionId && ct.classId === classId,
      );
    },
    async assignTeacher({ institutionId, classId, userId }) {
      if (
        [...store.classTeachers.values()].some(
          (ct) => ct.classId === classId && ct.userId === userId,
        )
      ) {
        throw new ConflictError('Teacher is already assigned to this class');
      }
      const user = store.users.get(userId)!;
      const id = nextId('ct');
      const record: ClassRosterMember = {
        id,
        institutionId,
        classId,
        userId,
        email: user.email,
        fullName: user.fullName,
        createdAt: new Date(),
      };
      store.classTeachers.set(id, record);
      return record;
    },
    async removeTeacher(institutionId, classId, userId) {
      const found = [...store.classTeachers.values()].find(
        (ct) =>
          ct.institutionId === institutionId &&
          ct.classId === classId &&
          ct.userId === userId,
      );
      if (!found) {
        return false;
      }
      return store.classTeachers.delete(found.id);
    },
    async listEnrollments(institutionId, classId) {
      return [...store.classEnrollments.values()].filter(
        (ce) => ce.institutionId === institutionId && ce.classId === classId,
      );
    },
    async enrollStudent({ institutionId, classId, userId }) {
      if (
        [...store.classEnrollments.values()].some(
          (ce) => ce.classId === classId && ce.userId === userId,
        )
      ) {
        throw new ConflictError('Student is already enrolled in this class');
      }
      const user = store.users.get(userId)!;
      const id = nextId('ce');
      const record: ClassRosterMember = {
        id,
        institutionId,
        classId,
        userId,
        email: user.email,
        fullName: user.fullName,
        createdAt: new Date(),
      };
      store.classEnrollments.set(id, record);
      return record;
    },
    async removeEnrollment(institutionId, classId, userId) {
      const found = [...store.classEnrollments.values()].find(
        (ce) =>
          ce.institutionId === institutionId &&
          ce.classId === classId &&
          ce.userId === userId,
      );
      if (!found) {
        return false;
      }
      return store.classEnrollments.delete(found.id);
    },
  };

  const lessonsRepo: LessonsRepositoryPort = {
    async listByClassInInstitution(institutionId, classId, options) {
      return [...store.lessons.values()]
        .filter(
          (l) =>
            l.institutionId === institutionId &&
            l.classId === classId &&
            (!options?.publishedOnly || l.isPublished),
        )
        .sort((a, b) => a.position - b.position);
    },
    async findByIdInInstitution(institutionId, lessonId) {
      const found = store.lessons.get(lessonId);
      return found && found.institutionId === institutionId ? found : null;
    },
    async createInClass(input) {
      const existing = await this.listByClassInInstitution(
        input.institutionId,
        input.classId,
      );
      const nextPos =
        existing.length > 0
          ? Math.max(...existing.map((l) => l.position)) + 1
          : 0;
      const id = nextId('lesson');
      const record: LessonRecord = {
        id,
        institutionId: input.institutionId,
        classId: input.classId,
        title: input.title,
        summary: input.summary,
        position: nextPos,
        isPublished: input.isPublished,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.lessons.set(id, record);
      return record;
    },
    async updateInInstitution(institutionId, lessonId, input) {
      const existing = await this.findByIdInInstitution(
        institutionId,
        lessonId,
      );
      if (!existing) {
        return null;
      }
      const updated: LessonRecord = {
        ...existing,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.summary !== undefined ? { summary: input.summary } : {}),
        ...(input.isPublished !== undefined
          ? { isPublished: input.isPublished }
          : {}),
        updatedAt: new Date(),
      };
      store.lessons.set(lessonId, updated);
      return updated;
    },
    async deleteInInstitution(institutionId, lessonId) {
      const existing = await this.findByIdInInstitution(
        institutionId,
        lessonId,
      );
      if (!existing) {
        return false;
      }
      store.lessons.delete(lessonId);
      const remaining = await this.listByClassInInstitution(
        institutionId,
        existing.classId,
      );
      remaining.forEach((item, index) => {
        store.lessons.set(item.id, { ...item, position: index });
      });
      return true;
    },
    async reorderInClass(institutionId, classId, lessonIds) {
      lessonIds.forEach((lessonId, index) => {
        const current = store.lessons.get(lessonId);
        if (
          current &&
          current.institutionId === institutionId &&
          current.classId === classId
        ) {
          store.lessons.set(lessonId, {
            ...current,
            position: index,
            updatedAt: new Date(),
          });
        }
      });
      return this.listByClassInInstitution(institutionId, classId);
    },
  };

  const tokenVerifier: Pick<ClerkTokenVerifier, 'verifyBearerToken'> = {
    async verifyBearerToken(token) {
      const identity = tokenIdentities[token];
      if (!identity) {
        throw new UnauthorizedAccessError('Invalid token');
      }
      return identity;
    },
  };

  return {
    usersRepo,
    membershipResolver,
    institutionsRepo,
    membershipsRepo,
    coursesRepo,
    classesRepo,
    lessonsRepo,
    tokenVerifier,
  };
}

describe('Academic Structure RBAC & Cross-Tenant Isolation', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const harness = createAcademicTestHarness();
    const env = loadEnv({
      NODE_ENV: 'test',
      PORT: '3000',
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/aion_test',
      CLERK_SECRET_KEY: 'sk_test_academic',
      CLERK_PUBLISHABLE_KEY: 'pk_test_academic',
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(USERS_REPOSITORY)
      .useValue(harness.usersRepo)
      .overrideProvider(TENANT_MEMBERSHIP_RESOLVER)
      .useValue(harness.membershipResolver)
      .overrideProvider(INSTITUTIONS_REPOSITORY)
      .useValue(harness.institutionsRepo)
      .overrideProvider(MEMBERSHIPS_REPOSITORY)
      .useValue(harness.membershipsRepo)
      .overrideProvider(COURSES_REPOSITORY)
      .useValue(harness.coursesRepo)
      .overrideProvider(CLASSES_REPOSITORY)
      .useValue(harness.classesRepo)
      .overrideProvider(LESSONS_REPOSITORY)
      .useValue(harness.lessonsRepo)
      .overrideProvider(ClerkTokenVerifier)
      .useValue(harness.tokenVerifier)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, env);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('enforces courses, classes, roster, lessons, and cross-tenant isolation end-to-end', async () => {
    // 1. Manager A creates Course A; Teacher A reads it; Student A is denied (403)
    const courseARes = await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({
        title: 'Foundations of Physics',
        code: 'phys-101',
        description: 'Classical mechanics',
      });
    expect(courseARes.status).toBe(201);
    const courseAId = (courseARes.body as { id: string }).id;
    expect((courseARes.body as { code: string }).code).toBe('PHYS-101');

    const dupCourseRes = await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({ title: 'Duplicate Physics', code: 'PHYS-101' });
    expect(dupCourseRes.status).toBe(409);

    const teacherCoursesRes = await request(app.getHttpServer())
      .get('/courses')
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a');
    expect(teacherCoursesRes.status).toBe(200);
    expect(teacherCoursesRes.body).toHaveLength(1);

    const teacherCreateCourseRes = await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({ title: 'Blocked' });
    expect(teacherCreateCourseRes.status).toBe(403);

    const studentCoursesRes = await request(app.getHttpServer())
      .get('/courses')
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', 'inst-a');
    expect(studentCoursesRes.status).toBe(403);

    // 2. Institution B cannot read Course A or create a Class linking to Course A
    const crossTenantCourseGet = await request(app.getHttpServer())
      .get(`/courses/${courseAId}`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', 'inst-b');
    expect(crossTenantCourseGet.status).toBe(404);

    const crossCourseClassRes = await request(app.getHttpServer())
      .post('/classes')
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', 'inst-b')
      .send({ courseId: courseAId, name: 'Cross-Tenant Class' });
    expect(crossCourseClassRes.status).toBe(404);

    // 3. Manager A creates Class A; assigns Teacher A; Teacher A enrolls Student A
    const classARes = await request(app.getHttpServer())
      .post('/classes')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({
        courseId: courseAId,
        name: 'Physics Cohort A',
        term: '2026.2',
      });
    expect(classARes.status).toBe(201);
    const classAId = (classARes.body as { id: string }).id;

    // Cross-institution teacher cannot be assigned (400)
    const invalidTeacherRes = await request(app.getHttpServer())
      .post(`/classes/${classAId}/teachers`)
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({ userId: 'user-b-tch' });
    expect(invalidTeacherRes.status).toBe(400);

    // Student membership cannot be assigned as teacher (400)
    const wrongRoleTeacherRes = await request(app.getHttpServer())
      .post(`/classes/${classAId}/teachers`)
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({ userId: 'user-a-stu' });
    expect(wrongRoleTeacherRes.status).toBe(400);

    const assignTeacherRes = await request(app.getHttpServer())
      .post(`/classes/${classAId}/teachers`)
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({ userId: 'user-a-tch' });
    expect(assignTeacherRes.status).toBe(201);

    const dupTeacherRes = await request(app.getHttpServer())
      .post(`/classes/${classAId}/teachers`)
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({ userId: 'user-a-tch' });
    expect(dupTeacherRes.status).toBe(409);

    // Unassigned teacher cannot enroll students or view class
    const unassignedEnrollRes = await request(app.getHttpServer())
      .post(`/classes/${classAId}/enrollments`)
      .set('Authorization', 'Bearer token-teacher-a2')
      .set('x-institution-id', 'inst-a')
      .send({ userId: 'user-a-stu' });
    expect(unassignedEnrollRes.status).toBe(403);

    // Assigned teacher enrolls Student A
    const enrollRes = await request(app.getHttpServer())
      .post(`/classes/${classAId}/enrollments`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({ userId: 'user-a-stu' });
    expect(enrollRes.status).toBe(201);

    // Teacher A sees only assigned class; Teacher A2 sees none
    const assignedListRes = await request(app.getHttpServer())
      .get('/classes')
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a');
    expect(assignedListRes.status).toBe(200);
    expect(assignedListRes.body).toHaveLength(1);

    const unassignedListRes = await request(app.getHttpServer())
      .get('/classes')
      .set('Authorization', 'Bearer token-teacher-a2')
      .set('x-institution-id', 'inst-a');
    expect(unassignedListRes.status).toBe(200);
    expect(unassignedListRes.body).toHaveLength(0);

    // 4. Lessons creation, atomic reorder, and student published-only visibility
    const lesson1Res = await request(app.getHttpServer())
      .post(`/classes/${classAId}/lessons`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({
        title: 'Kinematics',
        summary: 'Motion basics',
        isPublished: true,
      });
    expect(lesson1Res.status).toBe(201);
    const lesson1Id = (lesson1Res.body as { id: string }).id;

    const lesson2Res = await request(app.getHttpServer())
      .post(`/classes/${classAId}/lessons`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({ title: 'Dynamics (Draft)', isPublished: false });
    expect(lesson2Res.status).toBe(201);
    const lesson2Id = (lesson2Res.body as { id: string }).id;

    // Reorder [lesson2, lesson1]
    const reorderRes = await request(app.getHttpServer())
      .patch(`/classes/${classAId}/lessons/reorder`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({ lessonIds: [lesson2Id, lesson1Id] });
    expect(reorderRes.status).toBe(200);
    expect(
      (reorderRes.body as Array<{ id: string; position: number }>).map((l) => [
        l.id,
        l.position,
      ]),
    ).toEqual([
      [lesson2Id, 0],
      [lesson1Id, 1],
    ]);

    // Enrolled student sees only published lessons and gets 404 on draft
    const studentLessonsRes = await request(app.getHttpServer())
      .get(`/classes/${classAId}/lessons`)
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', 'inst-a');
    expect(studentLessonsRes.status).toBe(200);
    expect(studentLessonsRes.body).toHaveLength(1);
    expect((studentLessonsRes.body as Array<{ id: string }>)[0]?.id).toBe(
      lesson1Id,
    );

    const studentDraftRes = await request(app.getHttpServer())
      .get(`/lessons/${lesson2Id}`)
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', 'inst-a');
    expect(studentDraftRes.status).toBe(404);

    // Non-enrolled student is denied (403)
    const unenrolledLessonsRes = await request(app.getHttpServer())
      .get(`/classes/${classAId}/lessons`)
      .set('Authorization', 'Bearer token-student-a2')
      .set('x-institution-id', 'inst-a');
    expect(unenrolledLessonsRes.status).toBe(403);

    // Cross-tenant manager gets 404 without leaking existence
    const crossLessonRes = await request(app.getHttpServer())
      .get(`/lessons/${lesson1Id}`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', 'inst-b');
    expect(crossLessonRes.status).toBe(404);
  });
});
