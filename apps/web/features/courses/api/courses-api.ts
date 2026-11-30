import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  CourseSummary,
  CreateCourseInput,
  UpdateCourseInput,
} from '../../../shared/types';

export function fetchCourses(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
): Promise<CourseSummary[]> {
  return request<CourseSummary[]>('/courses', { institutionId });
}

export function fetchCourse(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  courseId: string,
): Promise<CourseSummary> {
  return request<CourseSummary>(`/courses/${courseId}`, { institutionId });
}

export function createCourse(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  input: CreateCourseInput,
): Promise<CourseSummary> {
  return request<CourseSummary>('/courses', {
    method: 'POST',
    institutionId,
    body: input,
  });
}

export function updateCourse(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  courseId: string,
  input: UpdateCourseInput,
): Promise<CourseSummary> {
  return request<CourseSummary>(`/courses/${courseId}`, {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}

export function deleteCourse(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  courseId: string,
): Promise<void> {
  return request<void>(`/courses/${courseId}`, {
    method: 'DELETE',
    institutionId,
  });
}
