import { describe, expect, it, vi } from 'vitest';

import {
  DomainValidationError,
  EntityNotFoundError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import type { ClassesService } from '../../classes/application/classes.service';
import type { LessonsService } from '../../lessons/lessons.service';
import type { AttendanceRepositoryPort } from '../domain/attendance.repository.port';
import { AttendanceService } from './attendance.service';

const now = new Date('2026-11-30T10:00:00.000Z');

const teacherTenant: TenantContext = {
  institutionId: 'inst-a',
  userId: 'teacher-1',
  role: 'TEACHER',
  membershipId: 'mem-teacher-1',
};

const studentTenant: TenantContext = {
  institutionId: 'inst-a',
  userId: 'student-1',
  role: 'STUDENT',
  membershipId: 'mem-student-1',
};

function createMocks() {
  const attendanceRepository: AttendanceRepositoryPort = {
    listSessionsByClassInInstitution: vi.fn(),
    findSessionByIdInInstitution: vi.fn(),
    createSession: vi.fn(),
    updateSessionInInstitution: vi.fn(),
    deleteSessionInInstitution: vi.fn(),
    listRecordsBySessionInInstitution: vi.fn(),
    listRecordsByClassAndStudentInInstitution: vi.fn(),
    upsertRecordsForSession: vi.fn(),
  };

  const classesService = {
    requireClassInInstitution: vi.fn().mockResolvedValue({ id: 'class-1' }),
    assertActorCanAccessClass: vi.fn().mockResolvedValue(undefined),
    assertActorCanManageLessonsOrEnrollments: vi
      .fn()
      .mockResolvedValue(undefined),
    isStudentEnrolledInClass: vi.fn().mockResolvedValue(true),
  } as unknown as ClassesService;

  const lessonsService = {
    requireLessonInInstitution: vi.fn().mockResolvedValue({
      id: 'lesson-1',
      institutionId: 'inst-a',
      classId: 'class-1',
    }),
  } as unknown as LessonsService;

  const service = new AttendanceService(
    attendanceRepository,
    classesService,
    lessonsService,
  );
  return { service, attendanceRepository, classesService, lessonsService };
}

describe('AttendanceService', () => {
  it('rejects linking a lesson that belongs to a different class', async () => {
    const { service, lessonsService } = createMocks();
    vi.mocked(lessonsService.requireLessonInInstitution).mockResolvedValue({
      id: 'lesson-other',
      institutionId: 'inst-a',
      classId: 'class-other',
      title: 'Other',
      summary: null,
      position: 0,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    });

    await expect(
      service.createSession(teacherTenant, 'class-1', {
        title: 'Lecture 1',
        sessionDate: '2026-04-12',
        lessonId: 'lesson-other',
      }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('rejects recording attendance for non-enrolled students', async () => {
    const { service, attendanceRepository, classesService } = createMocks();
    vi.mocked(
      attendanceRepository.findSessionByIdInInstitution,
    ).mockResolvedValue({
      id: 'sess-1',
      institutionId: 'inst-a',
      classId: 'class-1',
      lessonId: null,
      title: 'Lecture 1',
      sessionDate: '2026-04-12',
      notes: null,
      createdAt: now,
      updatedAt: now,
    });
    vi.mocked(classesService.isStudentEnrolledInClass).mockResolvedValue(false);

    await expect(
      service.upsertRecordsForSession(teacherTenant, 'sess-1', {
        records: [{ studentUserId: 'outsider', status: 'PRESENT' }],
      }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('throws EntityNotFoundError when session does not exist in institution', async () => {
    const { service, attendanceRepository } = createMocks();
    vi.mocked(
      attendanceRepository.findSessionByIdInInstitution,
    ).mockResolvedValue(null);

    await expect(
      service.listRecordsBySession(teacherTenant, 'missing-session'),
    ).rejects.toThrow(EntityNotFoundError);
  });

  it('computes student personal attendance summary across sessions', async () => {
    const { service, attendanceRepository } = createMocks();
    vi.mocked(
      attendanceRepository.listSessionsByClassInInstitution,
    ).mockResolvedValue([
      {
        id: 's-1',
        institutionId: 'inst-a',
        classId: 'class-1',
        lessonId: null,
        title: 'Day 1',
        sessionDate: '2026-04-01',
        notes: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 's-2',
        institutionId: 'inst-a',
        classId: 'class-1',
        lessonId: null,
        title: 'Day 2',
        sessionDate: '2026-04-03',
        notes: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    vi.mocked(
      attendanceRepository.listRecordsByClassAndStudentInInstitution,
    ).mockResolvedValue([
      {
        id: 'r-1',
        institutionId: 'inst-a',
        sessionId: 's-1',
        studentUserId: 'student-1',
        status: 'PRESENT',
        notes: null,
        recordedByUserId: 'teacher-1',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'r-2',
        institutionId: 'inst-a',
        sessionId: 's-2',
        studentUserId: 'student-1',
        status: 'ABSENT',
        notes: 'Sick leave',
        recordedByUserId: 'teacher-1',
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const summary = await service.getMyClassAttendance(
      studentTenant,
      'class-1',
    );
    expect(summary.totalSessions).toBe(2);
    expect(summary.presentCount).toBe(1);
    expect(summary.absentCount).toBe(1);
    expect(summary.attendanceRatePercentage).toBe(50);
  });
});
