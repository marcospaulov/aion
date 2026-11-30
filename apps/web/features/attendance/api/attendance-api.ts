import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  AttendanceRecordSummary,
  AttendanceSessionSummary,
  BulkUpsertAttendanceInput,
  CreateAttendanceSessionInput,
  StudentClassAttendanceSummary,
  UpdateAttendanceSessionInput,
} from '../../../shared/types';

export function fetchClassAttendanceSessions(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<AttendanceSessionSummary[]> {
  return request<AttendanceSessionSummary[]>(
    `/classes/${classId}/attendance-sessions`,
    { institutionId },
  );
}

export function createAttendanceSession(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
  input: CreateAttendanceSessionInput,
): Promise<AttendanceSessionSummary> {
  return request<AttendanceSessionSummary>(
    `/classes/${classId}/attendance-sessions`,
    {
      method: 'POST',
      institutionId,
      body: input,
    },
  );
}

export function updateAttendanceSession(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  sessionId: string,
  input: UpdateAttendanceSessionInput,
): Promise<AttendanceSessionSummary> {
  return request<AttendanceSessionSummary>(
    `/attendance-sessions/${sessionId}`,
    {
      method: 'PATCH',
      institutionId,
      body: input,
    },
  );
}

export function deleteAttendanceSession(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  sessionId: string,
): Promise<void> {
  return request<void>(`/attendance-sessions/${sessionId}`, {
    method: 'DELETE',
    institutionId,
  });
}

export function fetchSessionAttendanceRecords(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  sessionId: string,
): Promise<AttendanceRecordSummary[]> {
  return request<AttendanceRecordSummary[]>(
    `/attendance-sessions/${sessionId}/records`,
    { institutionId },
  );
}

export function saveSessionAttendanceRecords(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  sessionId: string,
  input: BulkUpsertAttendanceInput,
): Promise<AttendanceRecordSummary[]> {
  return request<AttendanceRecordSummary[]>(
    `/attendance-sessions/${sessionId}/records`,
    {
      method: 'PUT',
      institutionId,
      body: input,
    },
  );
}

export function fetchMyClassAttendance(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  classId: string,
): Promise<StudentClassAttendanceSummary> {
  return request<StudentClassAttendanceSummary>(
    `/classes/${classId}/attendance/me`,
    { institutionId },
  );
}
