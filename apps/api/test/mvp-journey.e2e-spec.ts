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
  MaterialRecord,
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

interface StoredMembership {
  id: string;
  institutionId: string;
  userId: string;
  role: InstitutionRole;
  createdAt: Date;
  updatedAt: Date;
}

function createJourneyHarness() {
  const now = new Date('2026-11-30T12:00:00.000Z');
  let seq = 0;
  const nextId = (prefix: string) => {
    seq += 1;
    return `${prefix}-${seq}`;
  };

  const institutions = new Map<string, InstitutionRecord>();
  const users = new Map<string, UserRecord>();
  const memberships = new Map<string, StoredMembership>();
  const courses = new Map<string, CourseRecord>();
  const classes = new Map<string, ClassWithCourse>();
  const classTeachers = new Set<string>();
  const classEnrollments = new Set<string>();
  const lessons = new Map<string, LessonRecord>();
  const materials = new Map<string, MaterialRecord>();
  const assessments = new Map<string, AssessmentRecord>();
  const gradeRows = new Map<string, GradeRecord>();
  const sessions = new Map<string, AttendanceSessionRecord>();
  const attendanceRows = new Map<string, AttendanceRecordRow>();

  const tokenToClerk: Record<string, AuthenticatedClerkUser> = {
    'token-manager-a': {
      clerkUserId: 'clerk-manager-a',
      email: 'manager@alpha.edu',
      fullName: 'Alice Manager',
    },
    'token-teacher-a': {
      clerkUserId: 'clerk-teacher-a',
      email: 'teacher@alpha.edu',
      fullName: 'Arthur Teacher',
    },
    'token-student-a': {
      clerkUserId: 'clerk-student-a',
      email: 'student@alpha.edu',
      fullName: 'Amelia Student',
    },
    'token-unenrolled-a': {
      clerkUserId: 'clerk-unenrolled-a',
      email: 'unenrolled@alpha.edu',
      fullName: 'Owen Unenrolled',
    },
    'token-manager-b': {
      clerkUserId: 'clerk-manager-b',
      email: 'manager@beta.edu',
      fullName: 'Bruno Beta',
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
      Array.from(users.values()).find(
        (u) => u.email.toLowerCase() === email.toLowerCase(),
      ) ?? null,
    upsertFromClerkIdentity: async (input) => {
      const byClerk = Array.from(users.values()).find(
        (u) => u.clerkUserId === input.clerkUserId,
      );
      if (byClerk) {
        return byClerk;
      }
      const byEmail = Array.from(users.values()).find(
        (u) => u.email.toLowerCase() === input.email.toLowerCase(),
      );
      if (byEmail) {
        const linked: UserRecord = {
          ...byEmail,
          clerkUserId: input.clerkUserId,
          fullName: input.fullName || byEmail.fullName,
          updatedAt: new Date(),
        };
        users.set(linked.id, linked);
        return linked;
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
    createPendingUser: async (email, fullName) => {
      const created: UserRecord = {
        id: nextId('user'),
        clerkUserId: `pending_${email}`,
        email,
        fullName,
        createdAt: now,
        updatedAt: now,
      };
      users.set(created.id, created);
      return created;
    },
    findMembershipsForUser: async (userId): Promise<UserMembershipSummary[]> =>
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
      const found = Array.from(memberships.values()).find(
        (m) => m.institutionId === institutionId && m.userId === user.id,
      );
      if (!found) {
        return null;
      }
      return {
        institutionId: found.institutionId,
        userId: found.userId,
        clerkUserId: user.clerkUserId,
        role: found.role,
      };
    },
  };

  const institutionsRepository: InstitutionsRepositoryPort = {
    findById: async (id) => institutions.get(id) ?? null,
    findBySlug: async (slug) =>
      Array.from(institutions.values()).find((i) => i.slug === slug) ?? null,
    createWithManager: async (input) => {
      if (
        Array.from(institutions.values()).some((i) => i.slug === input.slug)
      ) {
        throw new ConflictError('Institution slug already exists');
      }
      const institution: InstitutionRecord = {
        id: nextId('inst'),
        name: input.name,
        slug: input.slug,
        createdAt: now,
        updatedAt: now,
      };
      institutions.set(institution.id, institution);
      const membership: StoredMembership = {
        id: nextId('mem'),
        institutionId: institution.id,
        userId: input.creatorUserId,
        role: 'MANAGER',
        createdAt: now,
        updatedAt: now,
      };
      memberships.set(membership.id, membership);
      return institution;
    },
    updateById: async (id, input) => {
      const existing = institutions.get(id);
      if (!existing) {
        return null;
      }
      const updated: InstitutionRecord = {
        ...existing,
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        updatedAt: new Date(),
      };
      institutions.set(id, updated);
      return updated;
    },
  };

  const toMembershipWithUser = (m: StoredMembership): MembershipWithUser => {
    const user = users.get(m.userId)!;
    return {
      ...m,
      email: user.email,
      fullName: user.fullName,
    };
  };

  const membershipsRepository: MembershipsRepositoryPort = {
    listByInstitution: async (institutionId) =>
      Array.from(memberships.values())
        .filter((m) => m.institutionId === institutionId)
        .map(toMembershipWithUser),
    findByIdInInstitution: async (institutionId, membershipId) => {
      const m = memberships.get(membershipId);
      return m && m.institutionId === institutionId
        ? toMembershipWithUser(m)
        : null;
    },
    findByUserInInstitution: async (institutionId, userId) => {
      const m = Array.from(memberships.values()).find(
        (item) =>
          item.institutionId === institutionId && item.userId === userId,
      );
      return m ? toMembershipWithUser(m) : null;
    },
    countManagers: async (institutionId) =>
      Array.from(memberships.values()).filter(
        (m) => m.institutionId === institutionId && m.role === 'MANAGER',
      ).length,
    create: async (input) => {
      const created: StoredMembership = {
        id: nextId('mem'),
        institutionId: input.institutionId,
        userId: input.userId,
        role: input.role,
        createdAt: now,
        updatedAt: now,
      };
      memberships.set(created.id, created);
      return toMembershipWithUser(created);
    },
    updateRole: async ({ institutionId, membershipId, role }) => {
      const existing = memberships.get(membershipId);
      if (!existing || existing.institutionId !== institutionId) {
        return null;
      }
      const updated: StoredMembership = {
        ...existing,
        role,
        updatedAt: new Date(),
      };
      memberships.set(membershipId, updated);
      return toMembershipWithUser(updated);
    },
    deleteInInstitution: async (institutionId, membershipId) => {
      const existing = memberships.get(membershipId);
      if (!existing || existing.institutionId !== institutionId) {
        return false;
      }
      memberships.delete(membershipId);
      return true;
    },
  };

  const coursesRepository: CoursesRepositoryPort = {
    listByInstitution: async (institutionId) =>
      Array.from(courses.values()).filter(
        (c) => c.institutionId === institutionId,
      ),
    findByIdInInstitution: async (institutionId, courseId) => {
      const c = courses.get(courseId);
      return c && c.institutionId === institutionId ? c : null;
    },
    create: async (input) => {
      const created: CourseRecord = {
        id: nextId('course'),
        institutionId: input.institutionId,
        title: input.title,
        code: input.code,
        description: input.description,
        createdAt: now,
        updatedAt: now,
      };
      courses.set(created.id, created);
      return created;
    },
    updateInInstitution: async (institutionId, courseId, input) => {
      const existing = courses.get(courseId);
      if (!existing || existing.institutionId !== institutionId) {
        return null;
      }
      const updated: CourseRecord = {
        ...existing,
        ...input,
        updatedAt: new Date(),
      };
      courses.set(courseId, updated);
      return updated;
    },
    deleteInInstitution: async (institutionId, courseId) => {
      const existing = courses.get(courseId);
      if (!existing || existing.institutionId !== institutionId) {
        return false;
      }
      courses.delete(courseId);
      return true;
    },
  };

  const classesRepository: ClassesRepositoryPort = {
    listByInstitution: async (institutionId) =>
      Array.from(classes.values()).filter(
        (c) => c.institutionId === institutionId,
      ),
    listAssignedToTeacher: async (institutionId, teacherUserId) =>
      Array.from(classes.values()).filter(
        (c) =>
          c.institutionId === institutionId &&
          classTeachers.has(`${institutionId}:${c.id}:${teacherUserId}`),
      ),
    listEnrolledForStudent: async (institutionId, studentUserId) =>
      Array.from(classes.values()).filter(
        (c) =>
          c.institutionId === institutionId &&
          classEnrollments.has(`${institutionId}:${c.id}:${studentUserId}`),
      ),
    findByIdInInstitution: async (institutionId, classId) => {
      const c = classes.get(classId);
      return c && c.institutionId === institutionId ? c : null;
    },
    create: async (input) => {
      const course = courses.get(input.courseId)!;
      const created: ClassWithCourse = {
        id: nextId('class'),
        institutionId: input.institutionId,
        courseId: input.courseId,
        courseTitle: course.title,
        courseCode: course.code,
        name: input.name,
        term: input.term,
        description: input.description,
        createdAt: now,
        updatedAt: now,
      };
      classes.set(created.id, created);
      return created;
    },
    updateInInstitution: async (institutionId, classId, input) => {
      const existing = classes.get(classId);
      if (!existing || existing.institutionId !== institutionId) {
        return null;
      }
      const updated: ClassWithCourse = {
        ...existing,
        ...input,
        updatedAt: new Date(),
      };
      classes.set(classId, updated);
      return updated;
    },
    deleteInInstitution: async (institutionId, classId) => {
      const existing = classes.get(classId);
      if (!existing || existing.institutionId !== institutionId) {
        return false;
      }
      classes.delete(classId);
      return true;
    },
    isTeacherAssigned: async (institutionId, classId, userId) =>
      classTeachers.has(`${institutionId}:${classId}:${userId}`),
    isStudentEnrolled: async (institutionId, classId, userId) =>
      classEnrollments.has(`${institutionId}:${classId}:${userId}`),
    listTeachers: async (
      institutionId,
      classId,
    ): Promise<ClassRosterMember[]> =>
      Array.from(classTeachers)
        .filter((k) => k.startsWith(`${institutionId}:${classId}:`))
        .map((k) => {
          const userId = k.split(':')[2]!;
          const user = users.get(userId)!;
          return {
            id: k,
            institutionId,
            classId,
            userId,
            email: user.email,
            fullName: user.fullName,
            createdAt: now,
          };
        }),
    assignTeacher: async ({ institutionId, classId, userId }) => {
      const key = `${institutionId}:${classId}:${userId}`;
      if (classTeachers.has(key)) {
        throw new ConflictError('Teacher already assigned');
      }
      classTeachers.add(key);
      const user = users.get(userId)!;
      return {
        id: key,
        institutionId,
        classId,
        userId,
        email: user.email,
        fullName: user.fullName,
        createdAt: now,
      };
    },
    removeTeacher: async (institutionId, classId, userId) =>
      classTeachers.delete(`${institutionId}:${classId}:${userId}`),
    listEnrollments: async (
      institutionId,
      classId,
    ): Promise<ClassRosterMember[]> =>
      Array.from(classEnrollments)
        .filter((k) => k.startsWith(`${institutionId}:${classId}:`))
        .map((k) => {
          const userId = k.split(':')[2]!;
          const user = users.get(userId)!;
          return {
            id: k,
            institutionId,
            classId,
            userId,
            email: user.email,
            fullName: user.fullName,
            createdAt: now,
          };
        }),
    enrollStudent: async ({ institutionId, classId, userId }) => {
      const key = `${institutionId}:${classId}:${userId}`;
      if (classEnrollments.has(key)) {
        throw new ConflictError('Student already enrolled');
      }
      classEnrollments.add(key);
      const user = users.get(userId)!;
      return {
        id: key,
        institutionId,
        classId,
        userId,
        email: user.email,
        fullName: user.fullName,
        createdAt: now,
      };
    },
    removeEnrollment: async (institutionId, classId, userId) =>
      classEnrollments.delete(`${institutionId}:${classId}:${userId}`),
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
      const l = lessons.get(lessonId);
      return l && l.institutionId === institutionId ? l : null;
    },
    createInClass: async (input) => {
      const existing = Array.from(lessons.values()).filter(
        (l) =>
          l.institutionId === input.institutionId &&
          l.classId === input.classId,
      );
      const created: LessonRecord = {
        id: nextId('lesson'),
        institutionId: input.institutionId,
        classId: input.classId,
        title: input.title,
        summary: input.summary,
        position: existing.length,
        isPublished: input.isPublished,
        createdAt: now,
        updatedAt: now,
      };
      lessons.set(created.id, created);
      return created;
    },
    updateInInstitution: async (institutionId, lessonId, input) => {
      const existing = lessons.get(lessonId);
      if (!existing || existing.institutionId !== institutionId) {
        return null;
      }
      const updated: LessonRecord = {
        ...existing,
        ...input,
        updatedAt: new Date(),
      };
      lessons.set(lessonId, updated);
      return updated;
    },
    deleteInInstitution: async (institutionId, lessonId) => {
      const existing = lessons.get(lessonId);
      if (!existing || existing.institutionId !== institutionId) {
        return false;
      }
      lessons.delete(lessonId);
      return true;
    },
    reorderInClass: async (institutionId, classId, lessonIds) => {
      lessonIds.forEach((id, index) => {
        const existing = lessons.get(id);
        if (
          existing &&
          existing.institutionId === institutionId &&
          existing.classId === classId
        ) {
          lessons.set(id, { ...existing, position: index });
        }
      });
      return lessonsRepository.listByClassInInstitution(institutionId, classId);
    },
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
        title: input.title,
        type: input.type,
        contentMarkdown: input.contentMarkdown,
        youtubeVideoId: input.youtubeVideoId,
        externalUrl: input.externalUrl,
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
        ...input,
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
      return true;
    },
    reorderInLesson: async (institutionId, lessonId, materialIds) => {
      materialIds.forEach((id, index) => {
        const existing = materials.get(id);
        if (
          existing &&
          existing.institutionId === institutionId &&
          existing.lessonId === lessonId
        ) {
          materials.set(id, { ...existing, position: index });
        }
      });
      return materialsRepository.listByLessonInInstitution(
        institutionId,
        lessonId,
      );
    },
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

describe('MVP End-to-End Journey (Manager -> Teacher -> Student + Tenant Isolation)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const harness = createJourneyHarness();

    const moduleFixture = await Test.createTestingModule({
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

    app = moduleFixture.createNestApplication();
    configureApp(app, loadEnv({ NODE_ENV: 'test' }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('executes the complete Manager -> Teacher -> Student journey and enforces tenant/enrollment isolation', async () => {
    const server = app.getHttpServer();

    // 1. Health check
    await request(server)
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', service: 'aion-api' });

    // 2. Manager A creates Institution A; Manager B creates Institution B
    await request(server)
      .get('/me')
      .set('Authorization', 'Bearer token-manager-a')
      .expect(200);

    const instARes = await request(server)
      .post('/institutions')
      .set('Authorization', 'Bearer token-manager-a')
      .send({ name: 'Alpha Academy', slug: 'alpha-academy' })
      .expect(201);
    const instAId = instARes.body.id as string;

    const instBRes = await request(server)
      .post('/institutions')
      .set('Authorization', 'Bearer token-manager-b')
      .send({ name: 'Beta Institute', slug: 'beta-institute' })
      .expect(201);
    const instBId = instBRes.body.id as string;

    // 3. Manager A adds Teacher A, Student A, and Unenrolled Student A
    const teacherMemRes = await request(server)
      .post('/memberships')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', instAId)
      .send({
        email: 'teacher@alpha.edu',
        fullName: 'Arthur Teacher',
        role: 'TEACHER',
      })
      .expect(201);
    const teacherUserId = teacherMemRes.body.userId as string;

    const studentMemRes = await request(server)
      .post('/memberships')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', instAId)
      .send({
        email: 'student@alpha.edu',
        fullName: 'Amelia Student',
        role: 'STUDENT',
      })
      .expect(201);
    const studentUserId = studentMemRes.body.userId as string;

    await request(server)
      .post('/memberships')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', instAId)
      .send({
        email: 'unenrolled@alpha.edu',
        fullName: 'Owen Unenrolled',
        role: 'STUDENT',
      })
      .expect(201);

    // Sync Clerk identities for Teacher, Student, and Unenrolled Student
    await request(server)
      .get('/me')
      .set('Authorization', 'Bearer token-teacher-a')
      .expect(200);
    await request(server)
      .get('/me')
      .set('Authorization', 'Bearer token-student-a')
      .expect(200);
    await request(server)
      .get('/me')
      .set('Authorization', 'Bearer token-unenrolled-a')
      .expect(200);

    // 4. Manager A creates Course & Class, assigns Teacher A, enrolls Student A
    const courseRes = await request(server)
      .post('/courses')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Foundations of Physics',
        code: 'PHYS-101',
        description: 'Classical mechanics and energy.',
      })
      .expect(201);
    const courseId = courseRes.body.id as string;

    const classRes = await request(server)
      .post('/classes')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', instAId)
      .send({
        courseId,
        name: 'Morning Cohort',
        term: '2026.2',
      })
      .expect(201);
    const classId = classRes.body.id as string;

    await request(server)
      .post(`/classes/${classId}/teachers`)
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', instAId)
      .send({ userId: teacherUserId })
      .expect(201);

    await request(server)
      .post(`/classes/${classId}/enrollments`)
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', instAId)
      .send({ userId: studentUserId })
      .expect(201);

    // 5. Teacher A creates ordered Lessons and attaches Markdown, YouTube, and External Link materials
    const lesson1Res = await request(server)
      .post(`/classes/${classId}/lessons`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Kinematics Lab',
        summary: 'Motion in one dimension',
        isPublished: true,
      })
      .expect(201);
    const lesson1Id = lesson1Res.body.id as string;

    const lesson2Res = await request(server)
      .post(`/classes/${classId}/lessons`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Orientation & Safety',
        summary: 'Course syllabus and lab rules',
        isPublished: true,
      })
      .expect(201);
    const lesson2Id = lesson2Res.body.id as string;

    // Reorder so Orientation comes first
    const reorderRes = await request(server)
      .patch(`/classes/${classId}/lessons/reorder`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({ lessonIds: [lesson2Id, lesson1Id] })
      .expect(200);
    expect(reorderRes.body.map((l: { id: string }) => l.id)).toEqual([
      lesson2Id,
      lesson1Id,
    ]);

    // Attach Markdown, YouTube, and External Link materials to Lesson 1
    await request(server)
      .post(`/lessons/${lesson1Id}/materials`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Lecture Notes',
        type: 'MARKDOWN',
        contentMarkdown:
          '# Kinematics\n\nVelocity is the derivative of position.',
      })
      .expect(201);

    const ytRes = await request(server)
      .post(`/lessons/${lesson1Id}/materials`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Free Fall Demo',
        type: 'YOUTUBE',
        youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      })
      .expect(201);
    expect(ytRes.body.youtubeVideoId).toBe('dQw4w9WgXcQ');

    await request(server)
      .post(`/lessons/${lesson1Id}/materials`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Reference Simulation',
        type: 'EXTERNAL_LINK',
        externalUrl:
          'https://phet.colorado.edu/en/simulations/projectile-motion',
      })
      .expect(201);

    // 6. Teacher A creates an Assessment + records grade, and creates an Attendance Session + records status
    const assessmentRes = await request(server)
      .post(`/classes/${classId}/assessments`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Midterm Exam',
        type: 'EXAM',
        maxScore: 100,
        weight: 2,
        isPublished: true,
      })
      .expect(201);
    const assessmentId = assessmentRes.body.id as string;

    await request(server)
      .put(`/assessments/${assessmentId}/grades`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        grades: [
          {
            studentUserId,
            score: 92,
            feedback: 'Strong derivation work.',
          },
        ],
      })
      .expect(200);

    const sessionRes = await request(server)
      .post(`/classes/${classId}/attendance-sessions`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Week 1 Lecture',
        sessionDate: '2026-11-30',
        lessonId: lesson1Id,
      })
      .expect(201);
    const sessionId = sessionRes.body.id as string;

    await request(server)
      .put(`/attendance-sessions/${sessionId}/records`)
      .set('Authorization', 'Bearer token-teacher-a')
      .set('x-institution-id', instAId)
      .send({
        records: [{ studentUserId, status: 'PRESENT', notes: 'On time' }],
      })
      .expect(200);

    // 7. Enrolled Student A verifies classes, ordered lessons, materials, personal grades, and personal attendance
    const studentClassesRes = await request(server)
      .get('/classes')
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', instAId)
      .expect(200);
    expect(studentClassesRes.body).toHaveLength(1);
    expect(studentClassesRes.body[0].id).toBe(classId);

    const studentLessonsRes = await request(server)
      .get(`/classes/${classId}/lessons`)
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', instAId)
      .expect(200);
    expect(studentLessonsRes.body.map((l: { id: string }) => l.id)).toEqual([
      lesson2Id,
      lesson1Id,
    ]);

    const studentMaterialsRes = await request(server)
      .get(`/lessons/${lesson1Id}/materials`)
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', instAId)
      .expect(200);
    expect(
      studentMaterialsRes.body.map((m: { type: string }) => m.type),
    ).toEqual(['MARKDOWN', 'YOUTUBE', 'EXTERNAL_LINK']);

    const studentGradesRes = await request(server)
      .get(`/classes/${classId}/grades/me`)
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', instAId)
      .expect(200);
    expect(studentGradesRes.body.weightedAveragePercentage).toBe(92);
    expect(studentGradesRes.body.entries[0].score).toBe(92);

    const studentAttendanceRes = await request(server)
      .get(`/classes/${classId}/attendance/me`)
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', instAId)
      .expect(200);
    expect(studentAttendanceRes.body.presentCount).toBe(1);
    expect(studentAttendanceRes.body.attendanceRatePercentage).toBe(100);

    // 8. Negative Boundary Assertions: Cross-tenant & Non-enrolled Student
    // Manager B forging x-institution-id of Institution A is rejected with 403
    await request(server)
      .get('/courses')
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', instAId)
      .expect(403);

    // Manager B under Institution B cannot read Institution A records by ID (404, no existence leak)
    await request(server)
      .get(`/courses/${courseId}`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', instBId)
      .expect(404);

    await request(server)
      .get(`/classes/${classId}`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', instBId)
      .expect(404);

    await request(server)
      .get(`/lessons/${lesson1Id}/materials`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', instBId)
      .expect(404);

    await request(server)
      .get(`/assessments/${assessmentId}/grades`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', instBId)
      .expect(404);

    await request(server)
      .get(`/attendance-sessions/${sessionId}/records`)
      .set('Authorization', 'Bearer token-manager-b')
      .set('x-institution-id', instBId)
      .expect(404);

    // Non-enrolled Student A in Institution A is blocked at every class/lesson/material/record boundary
    await request(server)
      .get(`/classes/${classId}/lessons`)
      .set('Authorization', 'Bearer token-unenrolled-a')
      .set('x-institution-id', instAId)
      .expect(403);

    await request(server)
      .get(`/lessons/${lesson1Id}/materials`)
      .set('Authorization', 'Bearer token-unenrolled-a')
      .set('x-institution-id', instAId)
      .expect(403);

    await request(server)
      .get(`/classes/${classId}/grades/me`)
      .set('Authorization', 'Bearer token-unenrolled-a')
      .set('x-institution-id', instAId)
      .expect(403);

    await request(server)
      .get(`/classes/${classId}/attendance/me`)
      .set('Authorization', 'Bearer token-unenrolled-a')
      .set('x-institution-id', instAId)
      .expect(403);

    // Enrolled Student A cannot mutate courses or materials (403)
    await request(server)
      .post('/courses')
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', instAId)
      .send({ title: 'Unauthorized Course' })
      .expect(403);

    await request(server)
      .post(`/lessons/${lesson1Id}/materials`)
      .set('Authorization', 'Bearer token-student-a')
      .set('x-institution-id', instAId)
      .send({
        title: 'Injected Note',
        type: 'MARKDOWN',
        contentMarkdown: 'Not allowed',
      })
      .expect(403);
  });
});
