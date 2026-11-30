import { Inject, Injectable } from '@nestjs/common';
import type {
  AssessmentSummary,
  BulkUpsertGradesInput,
  CreateAssessmentInput,
  GradeRecordSummary,
  StudentClassGradesSummary,
  StudentGradeEntry,
  UpdateAssessmentInput,
} from '@repo/api';

import type { AssessmentRecord } from '../../../shared/database/schema';
import {
  DomainValidationError,
  EntityNotFoundError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import { ClassesService } from '../../classes/application/classes.service';
import {
  computeScorePercentage,
  computeWeightedAveragePercentage,
  validateAssessmentCreatePayload,
  validateAssessmentUpdatePayload,
  validateGradeUpsertPayload,
} from '../domain/grade.policies';
import {
  GRADES_REPOSITORY,
  type GradesRepositoryPort,
  type GradeWithStudentRecord,
} from '../domain/grades.repository.port';

function toAssessmentSummary(record: AssessmentRecord): AssessmentSummary {
  return {
    id: record.id,
    institutionId: record.institutionId,
    classId: record.classId,
    title: record.title,
    type: record.type,
    description: record.description,
    maxScore: record.maxScore,
    weight: record.weight,
    dueDate: record.dueDate,
    isPublished: record.isPublished,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function toGradeRecordSummary(
  record: GradeWithStudentRecord,
): GradeRecordSummary {
  return {
    id: record.id,
    institutionId: record.institutionId,
    assessmentId: record.assessmentId,
    studentUserId: record.studentUserId,
    studentFullName: record.studentFullName,
    studentEmail: record.studentEmail,
    score: record.score,
    feedback: record.feedback,
    gradedByUserId: record.gradedByUserId,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class GradesService {
  constructor(
    @Inject(GRADES_REPOSITORY)
    private readonly gradesRepository: GradesRepositoryPort,
    private readonly classesService: ClassesService,
  ) {}

  async listAssessmentsByClass(
    tenant: TenantContext,
    classId: string,
  ): Promise<AssessmentSummary[]> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanAccessClass(tenant, classId);

    const rows =
      await this.gradesRepository.listAssessmentsByClassInInstitution(
        tenant.institutionId,
        classId,
        { publishedOnly: tenant.role === 'STUDENT' },
      );

    return rows.map(toAssessmentSummary);
  }

  async createAssessment(
    tenant: TenantContext,
    classId: string,
    input: CreateAssessmentInput,
  ): Promise<AssessmentSummary> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      classId,
    );

    const normalized = validateAssessmentCreatePayload(input);
    const created = await this.gradesRepository.createAssessment({
      institutionId: tenant.institutionId,
      classId,
      ...normalized,
    });

    return toAssessmentSummary(created);
  }

  async updateAssessment(
    tenant: TenantContext,
    assessmentId: string,
    input: UpdateAssessmentInput,
  ): Promise<AssessmentSummary> {
    const existing =
      await this.gradesRepository.findAssessmentByIdInInstitution(
        tenant.institutionId,
        assessmentId,
      );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      existing.classId,
    );

    const normalized = validateAssessmentUpdatePayload(input);

    if (
      normalized.maxScore !== undefined &&
      normalized.maxScore < existing.maxScore
    ) {
      const highestRecorded =
        await this.gradesRepository.findMaxRecordedScoreForAssessment(
          tenant.institutionId,
          assessmentId,
        );
      if (highestRecorded !== null && highestRecorded > normalized.maxScore) {
        throw new DomainValidationError(
          `Cannot reduce maxScore below the highest recorded grade (${highestRecorded})`,
        );
      }
    }

    const updated = await this.gradesRepository.updateAssessmentInInstitution(
      tenant.institutionId,
      assessmentId,
      normalized,
    );
    if (!updated) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toAssessmentSummary(updated);
  }

  async removeAssessment(
    tenant: TenantContext,
    assessmentId: string,
  ): Promise<void> {
    const existing =
      await this.gradesRepository.findAssessmentByIdInInstitution(
        tenant.institutionId,
        assessmentId,
      );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      existing.classId,
    );

    const deleted = await this.gradesRepository.deleteAssessmentInInstitution(
      tenant.institutionId,
      assessmentId,
    );
    if (!deleted) {
      throw new EntityNotFoundError('Resource not found');
    }
  }

  async listGradesByAssessment(
    tenant: TenantContext,
    assessmentId: string,
  ): Promise<GradeRecordSummary[]> {
    const assessment =
      await this.gradesRepository.findAssessmentByIdInInstitution(
        tenant.institutionId,
        assessmentId,
      );
    if (!assessment) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      assessment.classId,
    );

    const rows =
      await this.gradesRepository.listGradesByAssessmentInInstitution(
        tenant.institutionId,
        assessmentId,
      );

    return rows.map(toGradeRecordSummary);
  }

  async upsertGradesForAssessment(
    tenant: TenantContext,
    assessmentId: string,
    input: BulkUpsertGradesInput,
  ): Promise<GradeRecordSummary[]> {
    const assessment =
      await this.gradesRepository.findAssessmentByIdInInstitution(
        tenant.institutionId,
        assessmentId,
      );
    if (!assessment) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      assessment.classId,
    );

    if (!Array.isArray(input.grades) || input.grades.length === 0) {
      throw new DomainValidationError('At least one grade entry is required');
    }

    const seenStudentIds = new Set<string>();
    const normalizedGrades = input.grades.map((item) => {
      const normalized = validateGradeUpsertPayload(item, assessment.maxScore);
      if (seenStudentIds.has(normalized.studentUserId)) {
        throw new DomainValidationError(
          'Duplicate studentUserId in grade submission',
        );
      }
      seenStudentIds.add(normalized.studentUserId);
      return normalized;
    });

    for (const entry of normalizedGrades) {
      const isEnrolled = await this.classesService.isStudentEnrolledInClass(
        tenant.institutionId,
        assessment.classId,
        entry.studentUserId,
      );
      if (!isEnrolled) {
        throw new DomainValidationError(
          'Grades can only be recorded for students enrolled in this class',
        );
      }
    }

    const saved = await this.gradesRepository.upsertGradesForAssessment({
      institutionId: tenant.institutionId,
      assessmentId,
      gradedByUserId: tenant.userId,
      grades: normalizedGrades,
    });

    return saved.map(toGradeRecordSummary);
  }

  async getMyClassGrades(
    tenant: TenantContext,
    classId: string,
  ): Promise<StudentClassGradesSummary> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanAccessClass(tenant, classId);

    const [publishedAssessments, studentGrades] = await Promise.all([
      this.gradesRepository.listAssessmentsByClassInInstitution(
        tenant.institutionId,
        classId,
        { publishedOnly: true },
      ),
      this.gradesRepository.listGradesByClassAndStudentInInstitution(
        tenant.institutionId,
        classId,
        tenant.userId,
      ),
    ]);

    const gradeByAssessmentId = new Map(
      studentGrades.map((record) => [record.assessmentId, record]),
    );

    const entries: StudentGradeEntry[] = publishedAssessments.map(
      (assessment) => {
        const grade = gradeByAssessmentId.get(assessment.id);
        return {
          assessmentId: assessment.id,
          assessmentTitle: assessment.title,
          assessmentType: assessment.type,
          maxScore: assessment.maxScore,
          weight: assessment.weight,
          dueDate: assessment.dueDate,
          score: grade ? grade.score : null,
          percentage: grade
            ? computeScorePercentage(grade.score, assessment.maxScore)
            : null,
          feedback: grade ? grade.feedback : null,
          gradedAt: grade ? grade.updatedAt.toISOString() : null,
        };
      },
    );

    const gradedCount = entries.filter((entry) => entry.score !== null).length;
    const weightedAveragePercentage = computeWeightedAveragePercentage(entries);

    return {
      classId,
      studentUserId: tenant.userId,
      weightedAveragePercentage,
      gradedCount,
      totalAssessments: entries.length,
      entries,
    };
  }
}
