import {
  ATTENDANCE_STATUSES,
  type AttendanceStatus,
  type CreateAttendanceSessionInput,
  type UpdateAttendanceSessionInput,
  type UpsertAttendanceRecordInput,
} from '@repo/api';

import { DomainValidationError } from '../../../shared/domain/domain-error';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export interface NormalizedAttendanceSessionCreatePayload {
  title: string;
  sessionDate: string;
  lessonId: string | null;
  notes: string | null;
}

export interface NormalizedAttendanceSessionUpdatePayload {
  title?: string;
  sessionDate?: string;
  lessonId?: string | null;
  notes?: string | null;
}

export interface NormalizedAttendanceRecordUpsertPayload {
  studentUserId: string;
  status: AttendanceStatus;
  notes: string | null;
}

function normalizeTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new DomainValidationError('Attendance session title is required');
  }
  if (trimmed.length > 255) {
    throw new DomainValidationError(
      'Attendance session title must be 255 characters or fewer',
    );
  }
  return trimmed;
}

function normalizeSessionDate(raw: string): string {
  const trimmed = raw.trim();
  if (!ISO_DATE_REGEX.test(trimmed)) {
    throw new DomainValidationError('Session date must use YYYY-MM-DD format');
  }
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== trimmed
  ) {
    throw new DomainValidationError(
      'Session date is not a valid calendar date',
    );
  }
  return trimmed;
}

function normalizeOptionalText(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeStatus(raw: string): AttendanceStatus {
  if (!ATTENDANCE_STATUSES.includes(raw as AttendanceStatus)) {
    throw new DomainValidationError(
      `Attendance status must be one of: ${ATTENDANCE_STATUSES.join(', ')}`,
    );
  }
  return raw as AttendanceStatus;
}

export function validateAttendanceSessionCreatePayload(
  input: CreateAttendanceSessionInput,
): NormalizedAttendanceSessionCreatePayload {
  return {
    title: normalizeTitle(input.title),
    sessionDate: normalizeSessionDate(input.sessionDate),
    lessonId: normalizeOptionalText(input.lessonId),
    notes: normalizeOptionalText(input.notes),
  };
}

export function validateAttendanceSessionUpdatePayload(
  input: UpdateAttendanceSessionInput,
): NormalizedAttendanceSessionUpdatePayload {
  const payload: NormalizedAttendanceSessionUpdatePayload = {};

  if (input.title !== undefined) {
    payload.title = normalizeTitle(input.title);
  }
  if (input.sessionDate !== undefined) {
    payload.sessionDate = normalizeSessionDate(input.sessionDate);
  }
  if (input.lessonId !== undefined) {
    payload.lessonId = normalizeOptionalText(input.lessonId);
  }
  if (input.notes !== undefined) {
    payload.notes = normalizeOptionalText(input.notes);
  }

  return payload;
}

export function validateAttendanceRecordUpsertPayload(
  input: UpsertAttendanceRecordInput,
): NormalizedAttendanceRecordUpsertPayload {
  const studentUserId = input.studentUserId?.trim();
  if (!studentUserId) {
    throw new DomainValidationError('Student user ID is required');
  }

  return {
    studentUserId,
    status: normalizeStatus(input.status),
    notes: normalizeOptionalText(input.notes),
  };
}

export function computeAttendanceStats(
  statuses: Array<AttendanceStatus | null>,
): {
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  unrecordedCount: number;
  attendanceRatePercentage: number | null;
} {
  let presentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;
  let absentCount = 0;
  let unrecordedCount = 0;

  for (const status of statuses) {
    if (status === 'PRESENT') {
      presentCount += 1;
    } else if (status === 'LATE') {
      lateCount += 1;
    } else if (status === 'EXCUSED') {
      excusedCount += 1;
    } else if (status === 'ABSENT') {
      absentCount += 1;
    } else {
      unrecordedCount += 1;
    }
  }

  const recordedCount = presentCount + lateCount + excusedCount + absentCount;
  const attendanceRatePercentage =
    recordedCount === 0
      ? null
      : Math.round(
          ((presentCount + lateCount + excusedCount) / recordedCount) *
            100 *
            100,
        ) / 100;

  return {
    totalSessions: statuses.length,
    presentCount,
    lateCount,
    excusedCount,
    absentCount,
    unrecordedCount,
    attendanceRatePercentage,
  };
}
