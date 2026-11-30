import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  CreateLessonInput,
  LessonSummary,
  ReorderLessonsInput,
  UpdateLessonInput,
} from '../../../shared/types';

export function fetchClassLessons(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<LessonSummary[]> {
  return request<LessonSummary[]>(`/classes/${classId}/lessons`, {
    institutionId,
  });
}

export function fetchLesson(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  lessonId: string,
): Promise<LessonSummary> {
  return request<LessonSummary>(`/lessons/${lessonId}`, { institutionId });
}

export function createLesson(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  input: CreateLessonInput,
): Promise<LessonSummary> {
  return request<LessonSummary>(`/classes/${classId}/lessons`, {
    method: 'POST',
    institutionId,
    body: input,
  });
}

export function updateLesson(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  lessonId: string,
  input: UpdateLessonInput,
): Promise<LessonSummary> {
  return request<LessonSummary>(`/lessons/${lessonId}`, {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}

export function deleteLesson(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  lessonId: string,
): Promise<void> {
  return request<void>(`/lessons/${lessonId}`, {
    method: 'DELETE',
    institutionId,
  });
}

export function reorderClassLessons(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  input: ReorderLessonsInput,
): Promise<LessonSummary[]> {
  return request<LessonSummary[]>(`/classes/${classId}/lessons/reorder`, {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}
