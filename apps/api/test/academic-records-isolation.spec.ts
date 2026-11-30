import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { InstitutionRole, UserMembershipSummary } from '@repo/api';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module';
import {
  ATTENDANCE_REPOSITORY,
  type AttendanceRecordWithStudent,
  type AttendanceRepositoryPort,
} from '../src/modules/attendance/domain/attendance.repository.port';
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
  GRADES_REPOSITORY,
  type GradesRepositoryPort,
  type GradeWithStudentRecord,
} from '../src/modules/grades/domain/grades.repository.port';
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
  AssessmentRecord,
  AttendanceRecordRow,
  AttendanceSessionRecord,
  CourseRecord,
  GradeRecord,
  InstitutionRecord,
  LessonRecord,
  UserRecord,
} from '../src/shared/database/schema';
import { UnauthorizedAccessError } from '../src/shared/domain/domain-error';
import { configureApp } from '../src/shared/http/configure-app';
import {
  TENANT_MEMBERSHIP_RESOLVER,
  type TenantMembershipResolverPort,
} from '../src/shared/tenancy/tenant-membership.resolver';

function createAcademicRecordsHarness() {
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
      'user-student-a1',
      {
        id: 'user-student-a1',
        clerkUserId: 'clerk-student-a1',
        email: 'student1@alpha.edu',
        fullName: 'Student One',
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      'user-student-a2',
      {
        id: 'user-student-a2',
        clerkUserId: 'clerk-student-a2',
        email: 'student2@alpha.edu',
        fullName: 'Student Two',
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

  const memberships: Array<{
    id: string;
    institutionId: string;
    userId: string;
    role: InstitutionRole;
    createdAt: Date;
    updatedAt: Date;
  }> = [
    {
      id: 'mem-teacher-a',
      institutionId: 'inst-a',
      userId: 'user-teacher-a',
      role: 'TEACHER',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'mem-unassigned-teacher-a',
      institutionId: 'inst-a',
      userId: 'user-unassigned-teacher-a',
      role: 'TEACHER',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'mem-student-a1',
      institutionId: 'inst-a',
      userId: 'user-student-a1',
      role: 'STUDENT',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'mem-student-a2',
      institutionId: 'inst-a',
      userId: 'user-student-a2',
      role: 'STUDENT',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'mem-unenrolled-student-a',
      institutionId: 'inst-a',
      userId: 'user-unenrolled-student-a',
      role: 'STUDENT',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'mem-manager-b',
      institutionId: 'inst-b',
      userId: 'user-manager-b',
      role: 'MANAGER',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const courses = new Map<string, CourseRecord>([
    [
      'course-a',
      {
        id: 'course-a',
        institutionId: 'inst-a',
        title: 'Physics',
        code: 'PHY-101',
        description: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const classes = new Map<string, ClassWithCourse>([
    [
      'class-a',
      {
        id: 'class-a',
        institutionId: 'inst-a',
        courseId: 'course-a',
        courseTitle: 'Physics',
        courseCode: 'PHY-101',
        name: 'Physics A',
        term: '2026-S1',
        description: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const classTeachers = new Set<string>(['inst-a:class-a:user-teacher-a']);
  const classEnrollments = new Set<string>([
    'inst-a:class-a:user-student-a1',
    'inst-a:class-a:user-student-a2',
  ]);

  const lessons = new Map<string, LessonRecord>([
    [
      'lesson-a-1',
      {
        id: 'lesson-a-1',
        institutionId: 'inst-a',
        classId: 'class-a',
        title: 'Kinematics',
        summary: null,
        position: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
  ]);

  const assessments = new Map<string, AssessmentRecord>();
  const gradeRows = new Map<string, GradeRecord>();
  const sessions = new Map<string, AttendanceSessionRecord>();
  const attendanceRows = new Map<string, AttendanceRecordRow>();

  const tokenToClerk: Record<string, AuthenticatedClerkUser> = {
    'token-teacher-a': {
      clerkUserId: 'clerk-teacher-a',
      email: 'teacher@alpha.edu',
      fullName: 'Teacher Alpha',
    },
    'token-unassigned-teacher-a': {
      clerkUserId: 'clerk-unassigned-teacher-a',
      email: 'other-teacher@alpha.edu',
      fullName: 'Other Teacher',
    },
    'token-student-a1': {
      clerkUserId: 'clerk-student-a1',
      email: 'student1@alpha.edu',
      fullName: 'Student One',
    },
    'token-student-a2': {
      clerkUserId: 'clerk-student-a2',
      email: 'student2@alpha.edu',
      fullName: 'Student Two',
    },
    'token-unenrolled-student-a': {
      clerkUserId: 'clerk-unenrolled-student-a',
      email: 'unenrolled@alpha.edu',
      fullName: 'Unenrolled Student',
    },
    'token-manager-b': {
      clerkUserId: 'clerk-manager-b',
      email: 'manager@beta.edu',
      fullName: 'Manager Beta',
    },
  };

  const clerkTokenVerifier = {
    verifyBearerToken: async (token: string) => {
      const matched = tokenToClerk[token];
      if (!matched) {
        throw new UnauthorizedAccessError('Invalid token');
      }
      return matched;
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
    createInvitedUser: async (input) => {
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
      memberships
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
      const found = memberships.find(
        (m) => m.institutionId === institutionId && m.userId === user.id,
      );
      if (!found) {
        return null;
      }
      return {
        institutionId: found.institutionId,
        userId: found.userId,
        role: found.role,
        membershipId: found.id,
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
    listByInstitution: async (): Promise<MembershipWithUser[]> => [],
    findByIdInInstitution: async () => null,
    findByUserInInstitution: async () => null,
    countManagersInInstitution: async () => 1,
    createMembership: async () => {
      throw new Error('Not used');
    },
    updateRoleInInstitution: async () => null,
    deleteInInstitution: async () => false,
  };

  const coursesRepository: CoursesRepositoryPort = {
    listByInstitution: async (institutionId) =>
      Array.from(courses.values()).filter(
        (c) => c.institutionId === institutionId,
      ),
    findByIdInInstitution: async (institutionId, id) => {
      const c = courses.get(id);
      return c && c.institutionId === institutionId ? c : null;
    },
    createInInstitution: async () => {
      throw new Error('Not used');
    },
    updateInInstitution: async () => null,
    deleteInInstitution: async () => false,
  };

  const classesRepository: ClassesRepositoryPort = {
    listByInstitution: async () => Array.from(classes.values()),
    listAssignedToTeacher: async () => Array.from(classes.values()),
    listEnrolledForStudent: async () => Array.from(classes.values()),
    findByIdInInstitution: async (institutionId, classId) => {
      const c = classes.get(classId);
      return c && c.institutionId === institutionId ? c : null;
    },
    createInInstitution: async () => {
      throw new Error('Not used');
    },
    updateInInstitution: async () => null,
    deleteInInstitution: async () => false,
    isTeacherAssigned: async (institutionId, classId, userId) =>
      classTeachers.has(`${institutionId}:${classId}:${userId}`),
    isStudentEnrolled: async (institutionId, classId, userId) =>
      classEnrollments.has(`${institutionId}:${classId}:${userId}`),
    listTeachersInClass: async (): Promise<ClassRosterMember[]> => [],
    assignTeacher: async () => {
      throw new Error('Not used');
    },
    removeTeacher: async () => false,
    listEnrollmentsInClass: async (): Promise<ClassRosterMember[]> => [],
    enrollStudent: async () => {
      throw new Error('Not used');
    },
    removeEnrollment: async () => false,
  };

  const lessonsRepository: LessonsRepositoryPort = {
    listByClassInInstitution: async (institutionId, classId) =>
      Array.from(lessons.values()).filter(
        (l) => l.institutionId === institutionId && l.classId === classId,
      ),
    findByIdInInstitution: async (institutionId, lessonId) => {
      const l = lessons.get(lessonId);
      return l && l.institutionId === institutionId ? l : null;
    },
    createInClass: async () => {
      throw new Error('Not used');
    },
    updateInInstitution: async () => null,
    deleteInInstitution: async () => false,
    reorderInClass: async () => [],
  };

  const materialsRepository: MaterialsRepositoryPort = {
    listByLessonInInstitution: async () => [],
    findByIdInInstitution: async () => null,
    createInLesson: async () => {
      throw new Error('Not used');
    },
    updateInInstitution: async () => null,
    deleteInInstitution: async () => false,
    reorderInLesson: async () => [],
  };

  const gradesRepository: GradesRepositoryPort = {
    listAssessmentsByClassInInstitution: async (
      institutionId,
      classId,
      options,
    ) =>
      Array.from(assessments.values()).filter(
        (a) =>
          a.institutionId === institutionId &&
          a.classId === classId &&
          (!options?.publishedOnly || a.isPublished),
      ),
    findAssessmentByIdInInstitution: async (institutionId, assessmentId) => {
      const found = assessments.get(assessmentId);
      return found && found.institutionId === institutionId ? found : null;
    },
    createAssessment: async (input) => {
      const created: AssessmentRecord = {
        id: nextId('assess'),
        institutionId: input.institutionId,
        classId: input.classId,
        title: input.title,
        type: input.type,
        description: input.description,
        maxScore: input.maxScore,
        weight: input.weight,
        dueDate: input.dueDate,
        isPublished: input.isPublished,
        createdAt: now,
        updatedAt: now,
      };
      assessments.set(created.id, created);
      return created;
    },
    updateAssessmentInInstitution: async (
      institutionId,
      assessmentId,
      input,
    ) => {
      const existing = assessments.get(assessmentId);
      if (!existing || existing.institutionId !== institutionId) {
        return null;
      }
      const updated: AssessmentRecord = {
        ...existing,
        ...input,
        updatedAt: new Date(),
      };
      assessments.set(assessmentId, updated);
      return updated;
    },
    deleteAssessmentInInstitution: async (institutionId, assessmentId) => {
      const existing = assessments.get(assessmentId);
      if (!existing || existing.institutionId !== institutionId) {
        return false;
      }
      assessments.delete(assessmentId);
      return true;
    },
    findMaxRecordedScoreForAssessment: async (institutionId, assessmentId) => {
      const scores = Array.from(gradeRows.values())
        .filter(
          (g) =>
            g.institutionId === institutionId &&
            g.assessmentId === assessmentId,
        )
        .map((g) => g.score);
      return scores.length > 0 ? Math.max(...scores) : null;
    },
    listGradesByAssessmentInInstitution: async (
      institutionId,
      assessmentId,
    ): Promise<GradeWithStudentRecord[]> =>
      Array.from(gradeRows.values())
        .filter(
          (g) =>
            g.institutionId === institutionId &&
            g.assessmentId === assessmentId,
        )
        .map((g) => {
          const user = users.get(g.studentUserId)!;
          return {
            ...g,
            studentFullName: user.fullName,
            studentEmail: user.email,
          };
        }),
    listGradesByClassAndStudentInInstitution: async (
      institutionId,
      classId,
      studentUserId,
    ) =>
      Array.from(gradeRows.values()).filter((g) => {
        const a = assessments.get(g.assessmentId);
        return (
          g.institutionId === institutionId &&
          g.studentUserId === studentUserId &&
          a?.classId === classId &&
          a.institutionId === institutionId
        );
      }),
    upsertGradesForAssessment: async (input) => {
      for (const item of input.grades) {
        const key = `${input.assessmentId}:${item.studentUserId}`;
        const existing = gradeRows.get(key);
        gradeRows.set(key, {
          id: existing?.id ?? nextId('grade'),
          institutionId: input.institutionId,
          assessmentId: input.assessmentId,
          studentUserId: item.studentUserId,
          score: item.score,
          feedback: item.feedback,
          gradedByUserId: input.gradedByUserId,
          createdAt: existing?.createdAt ?? now,
          updatedAt: new Date(),
        });
      }
      return gradesRepository.listGradesByAssessmentInInstitution(
        input.institutionId,
        input.assessmentId,
      );
    },
  };

  const attendanceRepository: AttendanceRepositoryPort = {
    listSessionsByClassInInstitution: async (institutionId, classId) =>
      Array.from(sessions.values()).filter(
        (s) => s.institutionId === institutionId && s.classId === classId,
      ),
    findSessionByIdInInstitution: async (institutionId, sessionId) => {
      const found = sessions.get(sessionId);
      return found && found.institutionId === institutionId ? found : null;
    },
    createSession: async (input) => {
      const created: AttendanceSessionRecord = {
        id: nextId('sess'),
        institutionId: input.institutionId,
        classId: input.classId,
        lessonId: input.lessonId,
        title: input.title,
        sessionDate: input.sessionDate,
        notes: input.notes,
        createdAt: now,
        updatedAt: now,
      };
      sessions.set(created.id, created);
      return created;
    },
    updateSessionInInstitution: async (institutionId, sessionId, input) => {
      const existing = sessions.get(sessionId);
      if (!existing || existing.institutionId !== institutionId) {
        return null;
      }
      const updated: AttendanceSessionRecord = {
        ...existing,
        ...input,
        updatedAt: new Date(),
      };
      sessions.set(sessionId, updated);
      return updated;
    },
    deleteSessionInInstitution: async (institutionId, sessionId) => {
      const existing = sessions.get(sessionId);
      if (!existing || existing.institutionId !== institutionId) {
        return false;
      }
      sessions.delete(sessionId);
      return true;
    },
    listRecordsBySessionInInstitution: async (
      institutionId,
      sessionId,
    ): Promise<AttendanceRecordWithStudent[]> =>
      Array.from(attendanceRows.values())
        .filter(
          (r) => r.institutionId === institutionId && r.sessionId === sessionId,
        )
        .map((r) => {
          const user = users.get(r.studentUserId)!;
          return {
            ...r,
            studentFullName: user.fullName,
            studentEmail: user.email,
          };
        }),
    listRecordsByClassAndStudentInInstitution: async (
      institutionId,
      classId,
      studentUserId,
    ) =>
      Array.from(attendanceRows.values()).filter((r) => {
        const s = sessions.get(r.sessionId);
        return (
          r.institutionId === institutionId &&
          r.studentUserId === studentUserId &&
          s?.classId === classId &&
          s.institutionId === institutionId
        );
      }),
    upsertRecordsForSession: async (input) => {
      for (const item of input.records) {
        const key = `${input.sessionId}:${item.studentUserId}`;
        const existing = attendanceRows.get(key);
        attendanceRows.set(key, {
          id: existing?.id ?? nextId('att'),
          institutionId: input.institutionId,
          sessionId: input.sessionId,
          studentUserId: item.studentUserId,
          status: item.status,
          notes: item.notes,
          recordedByUserId: input.recordedByUserId,
          createdAt: existing?.createdAt ?? now,
          updatedAt: new Date(),
        });
      }
      return attendanceRepository.listRecordsBySessionInInstitution(
        input.institutionId,
        input.sessionId,
      );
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
    gradesRepository,
    attendanceRepository,
  };
}

describe('Academic Records (Grades & Attendance) RBAC and Cross-Tenant Isolation', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const harness = createAcademicRecordsHarness();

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
      .overrideProvider(GRADES_REPOSITORY)
      .useValue(harness.gradesRepository)
      .overrideProvider(ATTENDANCE_REPOSITORY)
      .useValue(harness.attendanceRepository)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, loadEnv(process.env));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('enforces grades lifecycle, student self-only visibility, and tenant isolation', async () => {
    // Assigned teacher creates a published and a draft assessment
    const publishedRes = await request(app.getHttpServer())
      .post('/classes/class-a/assessments')
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({
        title: 'Midterm Exam',
        type: 'EXAM',
        maxScore: 100,
        weight: 2,
        dueDate: '2026-05-10',
        isPublished: true,
      })
      .expect(201);

    const publishedId = publishedRes.body.id as string;

    await request(app.getHttpServer())
      .post('/classes/class-a/assessments')
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({
        title: 'Draft Pop Quiz',
        type: 'QUIZ',
        maxScore: 10,
        isPublished: false,
      })
      .expect(201);

    // Unassigned teacher cannot create assessments
    await request(app.getHttpServer())
      .post('/classes/class-a/assessments')
      .set('Authorization', 'Bearer token-unassigned-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({ title: 'Unauthorized', type: 'QUIZ', maxScore: 10 })
      .expect(403);

    // Assigned teacher records grades for enrolled students
    await request(app.getHttpServer())
      .put(`/assessments/${publishedId}/grades`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({
        grades: [
          {
            studentUserId: 'user-student-a1',
            score: 92,
            feedback: 'Strong reasoning',
          },
          {
            studentUserId: 'user-student-a2',
            score: 75,
            feedback: 'Review chapter 3',
          },
        ],
      })
      .expect(200);

    // Rejects grading an unenrolled student
    await request(app.getHttpServer())
      .put(`/assessments/${publishedId}/grades`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({
        grades: [{ studentUserId: 'user-unenrolled-student-a', score: 80 }],
      })
      .expect(400);

    // Student 1 sees only published assessments and ONLY their own grade
    const studentAssessments = await request(app.getHttpServer())
      .get('/classes/class-a/assessments')
      .set('Authorization', 'Bearer token-student-a1')
      .set('x-institution-id', 'inst-a')
      .expect(200);
    expect(studentAssessments.body).toHaveLength(1);
    expect(studentAssessments.body[0].title).toBe('Midterm Exam');

    const student1Grades = await request(app.getHttpServer())
      .get('/classes/class-a/grades/me')
      .set('Authorization', 'Bearer token-student-a1')
      .set('x-institution-id', 'inst-a')
      .expect(200);
    expect(student1Grades.body.weightedAveragePercentage).toBe(92);
    expect(student1Grades.body.entries).toHaveLength(1);
    expect(student1Grades.body.entries[0].score).toBe(92);

    // Student cannot read full class assessment grades (other students' scores)
    await request(app.getHttpServer())
      .get(`/assessments/${publishedId}/grades`)
      .set('Authorization', 'Bearer token-student-a1')
      .set('x-institution-id', 'inst-a')
      .expect(403);

    // Unenrolled student cannot read grades/me for class-a
    await request(app.getHttpServer())
      .get('/classes/class-a/grades/me')
      .set('Authorization', 'Bearer token-unenrolled-student-a')
      .set('x-institution-id', 'inst-a')
      .expect(403);

    // Manager from Institution B cannot access Institution A assessment (404 without leaking)
    await request(app.getHttpServer())
      .get(`/assessments/${publishedId}/grades`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', 'inst-b')
      .expect(404);

    // Forged x-institution-id header for Institution A by Manager B is rejected (403)
    await request(app.getHttpServer())
      .get(`/assessments/${publishedId}/grades`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', 'inst-a')
      .expect(403);
  });

  it('enforces attendance lifecycle, student self-only visibility, and tenant isolation', async () => {
    const sessionRes = await request(app.getHttpServer())
      .post('/classes/class-a/attendance-sessions')
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({
        title: 'Week 1 Lecture',
        sessionDate: '2026-04-01',
        lessonId: 'lesson-a-1',
        notes: 'In-person lab',
      })
      .expect(201);

    const sessionId = sessionRes.body.id as string;

    // Assigned teacher marks attendance
    await request(app.getHttpServer())
      .put(`/attendance-sessions/${sessionId}/records`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', 'inst-a')
      .send({
        records: [
          { studentUserId: 'user-student-a1', status: 'PRESENT' },
          {
            studentUserId: 'user-student-a2',
            status: 'LATE',
            notes: 'Arrived 10m late',
          },
        ],
      })
      .expect(200);

    // Student 1 sees only their own attendance
    const student1Att = await request(app.getHttpServer())
      .get('/classes/class-a/attendance/me')
      .set('Authorization', 'Bearer token-student-a1')
      .set('x-institution-id', 'inst-a')
      .expect(200);
    expect(student1Att.body.presentCount).toBe(1);
    expect(student1Att.body.lateCount).toBe(0);
    expect(student1Att.body.attendanceRatePercentage).toBe(100);

    // Student cannot read full session roster attendance
    await request(app.getHttpServer())
      .get(`/attendance-sessions/${sessionId}/records`)
      .set('Authorization', 'Bearer token-student-a1')
      .set('x-institution-id', 'inst-a')
      .expect(403);

    // Cross-tenant Manager B gets 404 on Institution A session
    await request(app.getHttpServer())
      .get(`/attendance-sessions/${sessionId}/records`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', 'inst-b')
      .expect(404);
  });
});
