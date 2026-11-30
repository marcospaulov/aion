import { Injectable } from '@nestjs/common';
import type { AttendanceStatus } from '@repo/api';
import { asc, desc, eq } from 'drizzle-orm';

import { DatabaseService } from '../../../shared/database/database.service';
import {
  attendanceRecords,
  attendanceSessions,
  users,
  type AttendanceRecordRow,
  type AttendanceSessionRecord,
} from '../../../shared/database/schema';
import { andInstitutionScope } from '../../../shared/tenancy/tenant-scope';
import type {
  AttendanceRecordWithStudent,
  AttendanceRepositoryPort,
} from '../domain/attendance.repository.port';

@Injectable()
export class DrizzleAttendanceRepository implements AttendanceRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async listSessionsByClassInInstitution(
    institutionId: string,
    classId: string,
  ): Promise<AttendanceSessionRecord[]> {
    return this.databaseService.db
      .select()
      .from(attendanceSessions)
      .where(
        andInstitutionScope(
          attendanceSessions.institutionId,
          institutionId,
          eq(attendanceSessions.classId, classId),
        ),
      )
      .orderBy(
        desc(attendanceSessions.sessionDate),
        desc(attendanceSessions.createdAt),
      );
  }

  async findSessionByIdInInstitution(
    institutionId: string,
    sessionId: string,
  ): Promise<AttendanceSessionRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(attendanceSessions)
      .where(
        andInstitutionScope(
          attendanceSessions.institutionId,
          institutionId,
          eq(attendanceSessions.id, sessionId),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async createSession(input: {
    institutionId: string;
    classId: string;
    lessonId: string | null;
    title: string;
    sessionDate: string;
    notes: string | null;
  }): Promise<AttendanceSessionRecord> {
    const [created] = await this.databaseService.db
      .insert(attendanceSessions)
      .values({
        institutionId: input.institutionId,
        classId: input.classId,
        lessonId: input.lessonId,
        title: input.title,
        sessionDate: input.sessionDate,
        notes: input.notes,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create attendance session');
    }

    return created;
  }

  async updateSessionInInstitution(
    institutionId: string,
    sessionId: string,
    input: {
      title?: string;
      sessionDate?: string;
      lessonId?: string | null;
      notes?: string | null;
    },
  ): Promise<AttendanceSessionRecord | null> {
    const [updated] = await this.databaseService.db
      .update(attendanceSessions)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.sessionDate !== undefined
          ? { sessionDate: input.sessionDate }
          : {}),
        ...(input.lessonId !== undefined ? { lessonId: input.lessonId } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        updatedAt: new Date(),
      })
      .where(
        andInstitutionScope(
          attendanceSessions.institutionId,
          institutionId,
          eq(attendanceSessions.id, sessionId),
        ),
      )
      .returning();

    return updated ?? null;
  }

  async deleteSessionInInstitution(
    institutionId: string,
    sessionId: string,
  ): Promise<boolean> {
    const [deleted] = await this.databaseService.db
      .delete(attendanceSessions)
      .where(
        andInstitutionScope(
          attendanceSessions.institutionId,
          institutionId,
          eq(attendanceSessions.id, sessionId),
        ),
      )
      .returning({ id: attendanceSessions.id });

    return Boolean(deleted);
  }

  async listRecordsBySessionInInstitution(
    institutionId: string,
    sessionId: string,
  ): Promise<AttendanceRecordWithStudent[]> {
    return this.databaseService.db
      .select({
        id: attendanceRecords.id,
        institutionId: attendanceRecords.institutionId,
        sessionId: attendanceRecords.sessionId,
        studentUserId: attendanceRecords.studentUserId,
        status: attendanceRecords.status,
        notes: attendanceRecords.notes,
        recordedByUserId: attendanceRecords.recordedByUserId,
        createdAt: attendanceRecords.createdAt,
        updatedAt: attendanceRecords.updatedAt,
        studentFullName: users.fullName,
        studentEmail: users.email,
      })
      .from(attendanceRecords)
      .innerJoin(users, eq(attendanceRecords.studentUserId, users.id))
      .where(
        andInstitutionScope(
          attendanceRecords.institutionId,
          institutionId,
          eq(attendanceRecords.sessionId, sessionId),
        ),
      )
      .orderBy(asc(users.fullName), asc(users.email));
  }

  async listRecordsByClassAndStudentInInstitution(
    institutionId: string,
    classId: string,
    studentUserId: string,
  ): Promise<AttendanceRecordRow[]> {
    return this.databaseService.db
      .select({
        id: attendanceRecords.id,
        institutionId: attendanceRecords.institutionId,
        sessionId: attendanceRecords.sessionId,
        studentUserId: attendanceRecords.studentUserId,
        status: attendanceRecords.status,
        notes: attendanceRecords.notes,
        recordedByUserId: attendanceRecords.recordedByUserId,
        createdAt: attendanceRecords.createdAt,
        updatedAt: attendanceRecords.updatedAt,
      })
      .from(attendanceRecords)
      .innerJoin(
        attendanceSessions,
        eq(attendanceRecords.sessionId, attendanceSessions.id),
      )
      .where(
        andInstitutionScope(
          attendanceRecords.institutionId,
          institutionId,
          eq(attendanceSessions.institutionId, institutionId),
          eq(attendanceSessions.classId, classId),
          eq(attendanceRecords.studentUserId, studentUserId),
        ),
      );
  }

  async upsertRecordsForSession(input: {
    institutionId: string;
    sessionId: string;
    recordedByUserId: string;
    records: Array<{
      studentUserId: string;
      status: AttendanceStatus;
      notes: string | null;
    }>;
  }): Promise<AttendanceRecordWithStudent[]> {
    await this.databaseService.db.transaction(async (tx) => {
      const now = new Date();
      for (const item of input.records) {
        await tx
          .insert(attendanceRecords)
          .values({
            institutionId: input.institutionId,
            sessionId: input.sessionId,
            studentUserId: item.studentUserId,
            status: item.status,
            notes: item.notes,
            recordedByUserId: input.recordedByUserId,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [
              attendanceRecords.sessionId,
              attendanceRecords.studentUserId,
            ],
            set: {
              status: item.status,
              notes: item.notes,
              recordedByUserId: input.recordedByUserId,
              updatedAt: now,
            },
          });
      }
    });

    return this.listRecordsBySessionInInstitution(
      input.institutionId,
      input.sessionId,
    );
  }
}
