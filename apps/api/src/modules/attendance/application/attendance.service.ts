import { Inject, Injectable } from '@nestjs/common';
import type {
  AttendanceRecordSummary,
  AttendanceSessionSummary,
  BulkUpsertAttendanceInput,
  CreateAttendanceSessionInput,
  StudentAttendanceEntry,
  StudentClassAttendanceSummary,
  UpdateAttendanceSessionInput,
} from '@repo/api';

import type { AttendanceSessionRecord } from '../../../shared/database/schema';
import {
  DomainValidationError,
  EntityNotFoundError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import { ClassesService } from '../../classes/application/classes.service';
import { LessonsService } from '../../lessons/lessons.service';
import {
  computeAttendanceStats,
  validateAttendanceRecordUpsertPayload,
  validateAttendanceSessionCreatePayload,
  validateAttendanceSessionUpdatePayload,
} from '../domain/attendance.policies';
import {
  ATTENDANCE_REPOSITORY,
  type AttendanceRecordWithStudent,
  type AttendanceRepositoryPort,
} from '../domain/attendance.repository.port';

function toSessionSummary(
  record: AttendanceSessionRecord,
): AttendanceSessionSummary {
  return {
    id: record.id,
    institutionId: record.institutionId,
    classId: record.classId,
    lessonId: record.lessonId,
    title: record.title,
    sessionDate: record.sessionDate,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function toRecordSummary(
  record: AttendanceRecordWithStudent,
): AttendanceRecordSummary {
  return {
    id: record.id,
    institutionId: record.institutionId,
    sessionId: record.sessionId,
    studentUserId: record.studentUserId,
    studentFullName: record.studentFullName,
    studentEmail: record.studentEmail,
    status: record.status,
    notes: record.notes,
    recordedByUserId: record.recordedByUserId,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class AttendanceService {
  constructor(
    @Inject(ATTENDANCE_REPOSITORY)
    private readonly attendanceRepository: AttendanceRepositoryPort,
    private readonly classesService: ClassesService,
    private readonly lessonsService: LessonsService,
  ) {}

  private async verifyOptionalLessonBelongsToClass(
    institutionId: string,
    classId: string,
    lessonId: string | null | undefined,
  ): Promise<void> {
    if (!lessonId) {
      return;
    }

    const lesson = await this.lessonsService.requireLessonInInstitution(
      institutionId,
      lessonId,
    );
    if (lesson.classId !== classId) {
      throw new DomainValidationError(
        'Linked lesson must belong to the same class',
      );
    }
  }

  async listSessionsByClass(
    tenant: TenantContext,
    classId: string,
  ): Promise<AttendanceSessionSummary[]> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanAccessClass(tenant, classId);

    const rows =
      await this.attendanceRepository.listSessionsByClassInInstitution(
        tenant.institutionId,
        classId,
      );
    return rows.map(toSessionSummary);
  }

  async createSession(
    tenant: TenantContext,
    classId: string,
    input: CreateAttendanceSessionInput,
  ): Promise<AttendanceSessionSummary> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      classId,
    );

    const normalized = validateAttendanceSessionCreatePayload(input);
    await this.verifyOptionalLessonBelongsToClass(
      tenant.institutionId,
      classId,
      normalized.lessonId,
    );

    const created = await this.attendanceRepository.createSession({
      institutionId: tenant.institutionId,
      classId,
      ...normalized,
    });

    return toSessionSummary(created);
  }

  async updateSession(
    tenant: TenantContext,
    sessionId: string,
    input: UpdateAttendanceSessionInput,
  ): Promise<AttendanceSessionSummary> {
    const existing =
      await this.attendanceRepository.findSessionByIdInInstitution(
        tenant.institutionId,
        sessionId,
      );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      existing.classId,
    );

    const normalized = validateAttendanceSessionUpdatePayload(input);
    if (normalized.lessonId !== undefined && normalized.lessonId !== null) {
      await this.verifyOptionalLessonBelongsToClass(
        tenant.institutionId,
        existing.classId,
        normalized.lessonId,
      );
    }

    const updated = await this.attendanceRepository.updateSessionInInstitution(
      tenant.institutionId,
      sessionId,
      normalized,
    );
    if (!updated) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toSessionSummary(updated);
  }

  async removeSession(tenant: TenantContext, sessionId: string): Promise<void> {
    const existing =
      await this.attendanceRepository.findSessionByIdInInstitution(
        tenant.institutionId,
        sessionId,
      );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      existing.classId,
    );

    const deleted = await this.attendanceRepository.deleteSessionInInstitution(
      tenant.institutionId,
      sessionId,
    );
    if (!deleted) {
      throw new EntityNotFoundError('Resource not found');
    }
  }

  async listRecordsBySession(
    tenant: TenantContext,
    sessionId: string,
  ): Promise<AttendanceRecordSummary[]> {
    const session =
      await this.attendanceRepository.findSessionByIdInInstitution(
        tenant.institutionId,
        sessionId,
      );
    if (!session) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      session.classId,
    );

    const rows =
      await this.attendanceRepository.listRecordsBySessionInInstitution(
        tenant.institutionId,
        sessionId,
      );
    return rows.map(toRecordSummary);
  }

  async upsertRecordsForSession(
    tenant: TenantContext,
    sessionId: string,
    input: BulkUpsertAttendanceInput,
  ): Promise<AttendanceRecordSummary[]> {
    const session =
      await this.attendanceRepository.findSessionByIdInInstitution(
        tenant.institutionId,
        sessionId,
      );
    if (!session) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      session.classId,
    );

    if (!Array.isArray(input.records) || input.records.length === 0) {
      throw new DomainValidationError(
        'At least one attendance record is required',
      );
    }

    const seenStudentIds = new Set<string>();
    const normalizedRecords = input.records.map((item) => {
      const normalized = validateAttendanceRecordUpsertPayload(item);
      if (seenStudentIds.has(normalized.studentUserId)) {
        throw new DomainValidationError(
          'Duplicate studentUserId in attendance submission',
        );
      }
      seenStudentIds.add(normalized.studentUserId);
      return normalized;
    });

    for (const entry of normalizedRecords) {
      const isEnrolled = await this.classesService.isStudentEnrolledInClass(
        tenant.institutionId,
        session.classId,
        entry.studentUserId,
      );
      if (!isEnrolled) {
        throw new DomainValidationError(
          'Attendance can only be recorded for students enrolled in this class',
        );
      }
    }

    const saved = await this.attendanceRepository.upsertRecordsForSession({
      institutionId: tenant.institutionId,
      sessionId,
      recordedByUserId: tenant.userId,
      records: normalizedRecords,
    });

    return saved.map(toRecordSummary);
  }

  async getMyClassAttendance(
    tenant: TenantContext,
    classId: string,
  ): Promise<StudentClassAttendanceSummary> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanAccessClass(tenant, classId);

    const [sessions, records] = await Promise.all([
      this.attendanceRepository.listSessionsByClassInInstitution(
        tenant.institutionId,
        classId,
      ),
      this.attendanceRepository.listRecordsByClassAndStudentInInstitution(
        tenant.institutionId,
        classId,
        tenant.userId,
      ),
    ]);

    const recordBySessionId = new Map(
      records.map((record) => [record.sessionId, record]),
    );

    const entries: StudentAttendanceEntry[] = sessions.map((session) => {
      const record = recordBySessionId.get(session.id);
      return {
        sessionId: session.id,
        sessionTitle: session.title,
        sessionDate: session.sessionDate,
        lessonId: session.lessonId,
        status: record ? record.status : null,
        notes: record ? record.notes : null,
        recordedAt: record ? record.updatedAt.toISOString() : null,
      };
    });

    const stats = computeAttendanceStats(entries.map((entry) => entry.status));

    return {
      classId,
      studentUserId: tenant.userId,
      ...stats,
      entries,
    };
  }
}
