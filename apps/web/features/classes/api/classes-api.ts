import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  AssignClassTeacherInput,
  ClassEnrollmentItem,
  ClassSummary,
  ClassTeacherItem,
  CreateClassInput,
  EnrollClassStudentInput,
  UpdateClassInput,
} from '../../../shared/types';

export function fetchClasses(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  courseId?: string,
): Promise<ClassSummary[]> {
  const query = courseId ? `?courseId=${encodeURIComponent(courseId)}` : '';
  return request<ClassSummary[]>(`/classes${query}`, { institutionId });
}

export function fetchClass(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<ClassSummary> {
  return request<ClassSummary>(`/classes/${classId}`, { institutionId });
}

export function createClass(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  input: CreateClassInput,
): Promise<ClassSummary> {
  return request<ClassSummary>('/classes', {
    method: 'POST',
    institutionId,
    body: input,
  });
}

export function updateClass(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  input: UpdateClassInput,
): Promise<ClassSummary> {
  return request<ClassSummary>(`/classes/${classId}`, {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}

export function deleteClass(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<void> {
  return request<void>(`/classes/${classId}`, {
    method: 'DELETE',
    institutionId,
  });
}

export function fetchClassTeachers(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<ClassTeacherItem[]> {
  return request<ClassTeacherItem[]>(`/classes/${classId}/teachers`, {
    institutionId,
  });
}

export function assignClassTeacher(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  input: AssignClassTeacherInput,
): Promise<ClassTeacherItem> {
  return request<ClassTeacherItem>(`/classes/${classId}/teachers`, {
    method: 'POST',
    institutionId,
    body: input,
  });
}

export function removeClassTeacher(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  userId: string,
): Promise<void> {
  return request<void>(`/classes/${classId}/teachers/${userId}`, {
    method: 'DELETE',
    institutionId,
  });
}

export function fetchClassEnrollments(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<ClassEnrollmentItem[]> {
  return request<ClassEnrollmentItem[]>(`/classes/${classId}/enrollments`, {
    institutionId,
  });
}

export function enrollClassStudent(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  input: EnrollClassStudentInput,
): Promise<ClassEnrollmentItem> {
  return request<ClassEnrollmentItem>(`/classes/${classId}/enrollments`, {
    method: 'POST',
    institutionId,
    body: input,
  });
}

export function removeClassEnrollment(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  userId: string,
): Promise<void> {
  return request<void>(`/classes/${classId}/enrollments/${userId}`, {
    method: 'DELETE',
    institutionId,
  });
}
