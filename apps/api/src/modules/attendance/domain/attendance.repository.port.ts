import type { AttendanceStatus } from '@repo/api';

import type {
  AttendanceRecordRow,
  AttendanceSessionRecord,
} from '../../../shared/database/schema';

export interface AttendanceRecordWithStudent extends AttendanceRecordRow {
  studentFullName: string;
  studentEmail: string;
}

export const ATTENDANCE_REPOSITORY = Symbol('ATTENDANCE_REPOSITORY');

export interface AttendanceRepositoryPort {
  listSessionsByClassInInstitution(
    institutionId: string,
    classId: string,
  ): Promise<AttendanceSessionRecord[]>;

  findSessionByIdInInstitution(
    institutionId: string,
    sessionId: string,
  ): Promise<AttendanceSessionRecord | null>;

  createSession(input: {
    institutionId: string;
    classId: string;
    lessonId: string | null;
    title: string;
    sessionDate: string;
    notes: string | null;
  }): Promise<AttendanceSessionRecord>;

  updateSessionInInstitution(
    institutionId: string,
    sessionId: string,
    input: {
      title?: string;
      sessionDate?: string;
      lessonId?: string | null;
      notes?: string | null;
    },
  ): Promise<AttendanceSessionRecord | null>;

  deleteSessionInInstitution(
    institutionId: string,
    sessionId: string,
  ): Promise<boolean>;

  listRecordsBySessionInInstitution(
    institutionId: string,
    sessionId: string,
  ): Promise<AttendanceRecordWithStudent[]>;

  listRecordsByClassAndStudentInInstitution(
    institutionId: string,
    classId: string,
    studentUserId: string,
  ): Promise<AttendanceRecordRow[]>;

  upsertRecordsForSession(input: {
    institutionId: string;
    sessionId: string;
    recordedByUserId: string;
    records: Array<{
      studentUserId: string;
      status: AttendanceStatus;
      notes: string | null;
    }>;
  }): Promise<AttendanceRecordWithStudent[]>;
}
