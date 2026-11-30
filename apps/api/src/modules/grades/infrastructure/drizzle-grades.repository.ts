import { Injectable } from '@nestjs/common';
import type { AssessmentType } from '@repo/api';
import { asc, desc, eq, max } from 'drizzle-orm';

import { DatabaseService } from '../../../shared/database/database.service';
import {
  assessments,
  grades,
  users,
  type AssessmentRecord,
  type GradeRecord,
} from '../../../shared/database/schema';
import { andInstitutionScope } from '../../../shared/tenancy/tenant-scope';
import type {
  GradesRepositoryPort,
  GradeWithStudentRecord,
} from '../domain/grades.repository.port';

@Injectable()
export class DrizzleGradesRepository implements GradesRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async listAssessmentsByClassInInstitution(
    institutionId: string,
    classId: string,
    options?: { publishedOnly?: boolean },
  ): Promise<AssessmentRecord[]> {
    return this.databaseService.db
      .select()
      .from(assessments)
      .where(
        andInstitutionScope(
          assessments.institutionId,
          institutionId,
          eq(assessments.classId, classId),
          options?.publishedOnly
            ? eq(assessments.isPublished, true)
            : undefined,
        ),
      )
      .orderBy(asc(assessments.dueDate), desc(assessments.createdAt));
  }

  async findAssessmentByIdInInstitution(
    institutionId: string,
    assessmentId: string,
  ): Promise<AssessmentRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(assessments)
      .where(
        andInstitutionScope(
          assessments.institutionId,
          institutionId,
          eq(assessments.id, assessmentId),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async createAssessment(input: {
    institutionId: string;
    classId: string;
    title: string;
    type: AssessmentType;
    description: string | null;
    maxScore: number;
    weight: number;
    dueDate: string | null;
    isPublished: boolean;
  }): Promise<AssessmentRecord> {
    const [created] = await this.databaseService.db
      .insert(assessments)
      .values({
        institutionId: input.institutionId,
        classId: input.classId,
        title: input.title,
        type: input.type,
        description: input.description,
        maxScore: input.maxScore,
        weight: input.weight,
        dueDate: input.dueDate,
        isPublished: input.isPublished,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create assessment');
    }

    return created;
  }

  async updateAssessmentInInstitution(
    institutionId: string,
    assessmentId: string,
    input: {
      title?: string;
      type?: AssessmentType;
      description?: string | null;
      maxScore?: number;
      weight?: number;
      dueDate?: string | null;
      isPublished?: boolean;
    },
  ): Promise<AssessmentRecord | null> {
    const [updated] = await this.databaseService.db
      .update(assessments)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.maxScore !== undefined ? { maxScore: input.maxScore } : {}),
        ...(input.weight !== undefined ? { weight: input.weight } : {}),
        ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
        ...(input.isPublished !== undefined
          ? { isPublished: input.isPublished }
          : {}),
        updatedAt: new Date(),
      })
      .where(
        andInstitutionScope(
          assessments.institutionId,
          institutionId,
          eq(assessments.id, assessmentId),
        ),
      )
      .returning();

    return updated ?? null;
  }

  async deleteAssessmentInInstitution(
    institutionId: string,
    assessmentId: string,
  ): Promise<boolean> {
    const [deleted] = await this.databaseService.db
      .delete(assessments)
      .where(
        andInstitutionScope(
          assessments.institutionId,
          institutionId,
          eq(assessments.id, assessmentId),
        ),
      )
      .returning({ id: assessments.id });

    return Boolean(deleted);
  }

  async findMaxRecordedScoreForAssessment(
    institutionId: string,
    assessmentId: string,
  ): Promise<number | null> {
    const [row] = await this.databaseService.db
      .select({ maxScore: max(grades.score) })
      .from(grades)
      .where(
        andInstitutionScope(
          grades.institutionId,
          institutionId,
          eq(grades.assessmentId, assessmentId),
        ),
      );

    if (row?.maxScore === null || row?.maxScore === undefined) {
      return null;
    }
    return Number(row.maxScore);
  }

  async listGradesByAssessmentInInstitution(
    institutionId: string,
    assessmentId: string,
  ): Promise<GradeWithStudentRecord[]> {
    const rows = await this.databaseService.db
      .select({
        id: grades.id,
        institutionId: grades.institutionId,
        assessmentId: grades.assessmentId,
        studentUserId: grades.studentUserId,
        score: grades.score,
        feedback: grades.feedback,
        gradedByUserId: grades.gradedByUserId,
        createdAt: grades.createdAt,
        updatedAt: grades.updatedAt,
        studentFullName: users.fullName,
        studentEmail: users.email,
      })
      .from(grades)
      .innerJoin(users, eq(grades.studentUserId, users.id))
      .where(
        andInstitutionScope(
          grades.institutionId,
          institutionId,
          eq(grades.assessmentId, assessmentId),
        ),
      )
      .orderBy(asc(users.fullName), asc(users.email));

    return rows;
  }

  async listGradesByClassAndStudentInInstitution(
    institutionId: string,
    classId: string,
    studentUserId: string,
  ): Promise<GradeRecord[]> {
    const rows = await this.databaseService.db
      .select({
        id: grades.id,
        institutionId: grades.institutionId,
        assessmentId: grades.assessmentId,
        studentUserId: grades.studentUserId,
        score: grades.score,
        feedback: grades.feedback,
        gradedByUserId: grades.gradedByUserId,
        createdAt: grades.createdAt,
        updatedAt: grades.updatedAt,
      })
      .from(grades)
      .innerJoin(assessments, eq(grades.assessmentId, assessments.id))
      .where(
        andInstitutionScope(
          grades.institutionId,
          institutionId,
          eq(assessments.institutionId, institutionId),
          eq(assessments.classId, classId),
          eq(grades.studentUserId, studentUserId),
        ),
      );

    return rows;
  }

  async upsertGradesForAssessment(input: {
    institutionId: string;
    assessmentId: string;
    gradedByUserId: string;
    grades: Array<{
      studentUserId: string;
      score: number;
      feedback: string | null;
    }>;
  }): Promise<GradeWithStudentRecord[]> {
    await this.databaseService.db.transaction(async (tx) => {
      const now = new Date();
      for (const item of input.grades) {
        await tx
          .insert(grades)
          .values({
            institutionId: input.institutionId,
            assessmentId: input.assessmentId,
            studentUserId: item.studentUserId,
            score: item.score,
            feedback: item.feedback,
            gradedByUserId: input.gradedByUserId,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [grades.assessmentId, grades.studentUserId],
            set: {
              score: item.score,
              feedback: item.feedback,
              gradedByUserId: input.gradedByUserId,
              updatedAt: now,
            },
          });
      }
    });

    return this.listGradesByAssessmentInInstitution(
      input.institutionId,
      input.assessmentId,
    );
  }
}
