import type { AssessmentType } from '@repo/api';

import type {
  AssessmentRecord,
  GradeRecord,
} from '../../../shared/database/schema';

export interface GradeWithStudentRecord extends GradeRecord {
  studentFullName: string;
  studentEmail: string;
}

export const GRADES_REPOSITORY = Symbol('GRADES_REPOSITORY');

export interface GradesRepositoryPort {
  listAssessmentsByClassInInstitution(
    institutionId: string,
    classId: string,
    options?: { publishedOnly?: boolean },
  ): Promise<AssessmentRecord[]>;

  findAssessmentByIdInInstitution(
    institutionId: string,
    assessmentId: string,
  ): Promise<AssessmentRecord | null>;

  createAssessment(input: {
    institutionId: string;
    classId: string;
    title: string;
    type: AssessmentType;
    description: string | null;
    maxScore: number;
    weight: number;
    dueDate: string | null;
    isPublished: boolean;
  }): Promise<AssessmentRecord>;

  updateAssessmentInInstitution(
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
  ): Promise<AssessmentRecord | null>;

  deleteAssessmentInInstitution(
    institutionId: string,
    assessmentId: string,
  ): Promise<boolean>;

  findMaxRecordedScoreForAssessment(
    institutionId: string,
    assessmentId: string,
  ): Promise<number | null>;

  listGradesByAssessmentInInstitution(
    institutionId: string,
    assessmentId: string,
  ): Promise<GradeWithStudentRecord[]>;

  listGradesByClassAndStudentInInstitution(
    institutionId: string,
    classId: string,
    studentUserId: string,
  ): Promise<GradeRecord[]>;

  upsertGradesForAssessment(input: {
    institutionId: string;
    assessmentId: string;
    gradedByUserId: string;
    grades: Array<{
      studentUserId: string;
      score: number;
      feedback: string | null;
    }>;
  }): Promise<GradeWithStudentRecord[]>;
}
