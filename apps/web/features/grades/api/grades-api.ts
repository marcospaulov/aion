import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  AssessmentSummary,
  BulkUpsertGradesInput,
  CreateAssessmentInput,
  GradeRecordSummary,
  StudentClassGradesSummary,
  UpdateAssessmentInput,
} from '../../../shared/types';

export function fetchClassAssessments(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<AssessmentSummary[]> {
  return request<AssessmentSummary[]>(`/classes/${classId}/assessments`, {
    institutionId,
  });
}

export function createAssessment(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  input: CreateAssessmentInput,
): Promise<AssessmentSummary> {
  return request<AssessmentSummary>(`/classes/${classId}/assessments`, {
    method: 'POST',
    institutionId,
    body: input,
  });
}

export function updateAssessment(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  assessmentId: string,
  input: UpdateAssessmentInput,
): Promise<AssessmentSummary> {
  return request<AssessmentSummary>(`/assessments/${assessmentId}`, {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}

export function deleteAssessment(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  assessmentId: string,
): Promise<void> {
  return request<void>(`/assessments/${assessmentId}`, {
    method: 'DELETE',
    institutionId,
  });
}

export function fetchAssessmentGrades(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  assessmentId: string,
): Promise<GradeRecordSummary[]> {
  return request<GradeRecordSummary[]>(`/assessments/${assessmentId}/grades`, {
    institutionId,
  });
}

export function saveAssessmentGrades(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  assessmentId: string,
  input: BulkUpsertGradesInput,
): Promise<GradeRecordSummary[]> {
  return request<GradeRecordSummary[]>(`/assessments/${assessmentId}/grades`, {
    method: 'PUT',
    institutionId,
    body: input,
  });
}

export function fetchMyClassGrades(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<StudentClassGradesSummary> {
  return request<StudentClassGradesSummary>(`/classes/${classId}/grades/me`, {
    institutionId,
  });
}
