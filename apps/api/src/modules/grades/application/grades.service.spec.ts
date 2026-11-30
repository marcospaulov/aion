import { describe, expect, it, vi } from 'vitest';

import {
  DomainValidationError,
  EntityNotFoundError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import type { ClassesService } from '../../classes/application/classes.service';
import type { GradesRepositoryPort } from '../domain/grades.repository.port';
import { GradesService } from './grades.service';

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
  const gradesRepository: GradesRepositoryPort = {
    listAssessmentsByClassInInstitution: vi.fn(),
    findAssessmentByIdInInstitution: vi.fn(),
    createAssessment: vi.fn(),
    updateAssessmentInInstitution: vi.fn(),
    deleteAssessmentInInstitution: vi.fn(),
    findMaxRecordedScoreForAssessment: vi.fn(),
    listGradesByAssessmentInInstitution: vi.fn(),
    listGradesByClassAndStudentInInstitution: vi.fn(),
    upsertGradesForAssessment: vi.fn(),
  };

  const classesService = {
    requireClassInInstitution: vi.fn().mockResolvedValue({ id: 'class-1' }),
    assertActorCanAccessClass: vi.fn().mockResolvedValue(undefined),
    assertActorCanManageLessonsOrEnrollments: vi
      .fn()
      .mockResolvedValue(undefined),
    isStudentEnrolledInClass: vi.fn().mockResolvedValue(true),
  } as unknown as ClassesService;

  const service = new GradesService(gradesRepository, classesService);
  return { service, gradesRepository, classesService };
}

describe('GradesService', () => {
  it('lists only published assessments for students', async () => {
    const { service, gradesRepository } = createMocks();
    vi.mocked(
      gradesRepository.listAssessmentsByClassInInstitution,
    ).mockResolvedValue([]);

    await service.listAssessmentsByClass(studentTenant, 'class-1');

    expect(
      gradesRepository.listAssessmentsByClassInInstitution,
    ).toHaveBeenCalledWith('inst-a', 'class-1', { publishedOnly: true });
  });

  it('rejects reducing maxScore below an existing recorded grade', async () => {
    const { service, gradesRepository } = createMocks();
    vi.mocked(
      gradesRepository.findAssessmentByIdInInstitution,
    ).mockResolvedValue({
      id: 'assess-1',
      institutionId: 'inst-a',
      classId: 'class-1',
      title: 'Exam 1',
      type: 'EXAM',
      description: null,
      maxScore: 100,
      weight: 1,
      dueDate: null,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    });
    vi.mocked(
      gradesRepository.findMaxRecordedScoreForAssessment,
    ).mockResolvedValue(85);

    await expect(
      service.updateAssessment(teacherTenant, 'assess-1', { maxScore: 50 }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('rejects grading students not enrolled in the class', async () => {
    const { service, gradesRepository, classesService } = createMocks();
    vi.mocked(
      gradesRepository.findAssessmentByIdInInstitution,
    ).mockResolvedValue({
      id: 'assess-1',
      institutionId: 'inst-a',
      classId: 'class-1',
      title: 'Exam 1',
      type: 'EXAM',
      description: null,
      maxScore: 100,
      weight: 1,
      dueDate: null,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    });
    vi.mocked(classesService.isStudentEnrolledInClass).mockResolvedValue(false);

    await expect(
      service.upsertGradesForAssessment(teacherTenant, 'assess-1', {
        grades: [{ studentUserId: 'outsider-1', score: 90 }],
      }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('throws EntityNotFoundError when assessment does not exist in institution', async () => {
    const { service, gradesRepository } = createMocks();
    vi.mocked(
      gradesRepository.findAssessmentByIdInInstitution,
    ).mockResolvedValue(null);

    await expect(
      service.listGradesByAssessment(teacherTenant, 'missing-id'),
    ).rejects.toThrow(EntityNotFoundError);
  });

  it('computes student personal gradebook summary with weighted average', async () => {
    const { service, gradesRepository } = createMocks();
    vi.mocked(
      gradesRepository.listAssessmentsByClassInInstitution,
    ).mockResolvedValue([
      {
        id: 'a-1',
        institutionId: 'inst-a',
        classId: 'class-1',
        title: 'Quiz 1',
        type: 'QUIZ',
        description: null,
        maxScore: 10,
        weight: 1,
        dueDate: '2026-04-10',
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'a-2',
        institutionId: 'inst-a',
        classId: 'class-1',
        title: 'Midterm',
        type: 'EXAM',
        description: null,
        maxScore: 100,
        weight: 3,
        dueDate: '2026-05-01',
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    vi.mocked(
      gradesRepository.listGradesByClassAndStudentInInstitution,
    ).mockResolvedValue([
      {
        id: 'g-1',
        institutionId: 'inst-a',
        assessmentId: 'a-1',
        studentUserId: 'student-1',
        score: 8,
        feedback: 'Good start',
        gradedByUserId: 'teacher-1',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'g-2',
        institutionId: 'inst-a',
        assessmentId: 'a-2',
        studentUserId: 'student-1',
        score: 90,
        feedback: null,
        gradedByUserId: 'teacher-1',
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const summary = await service.getMyClassGrades(studentTenant, 'class-1');
    expect(summary.totalAssessments).toBe(2);
    expect(summary.gradedCount).toBe(2);
    // (80*1 + 90*3) / 4 = 87.5
    expect(summary.weightedAveragePercentage).toBe(87.5);
    expect(summary.entries[0]?.percentage).toBe(80);
    expect(summary.entries[1]?.percentage).toBe(90);
  });
});
