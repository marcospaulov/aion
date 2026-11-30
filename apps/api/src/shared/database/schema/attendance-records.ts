import { ATTENDANCE_STATUSES } from '@repo/api';
import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { attendanceSessions } from './attendance-sessions';
import { institutions } from './institutions';
import { users } from './users';

export const attendanceStatusEnum = pgEnum(
  'attendance_status',
  ATTENDANCE_STATUSES,
);

export const attendanceRecords = pgTable(
  'attendance_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => attendanceSessions.id, { onDelete: 'cascade' }),
    studentUserId: uuid('student_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: attendanceStatusEnum('status').notNull(),
    notes: text('notes'),
    recordedByUserId: uuid('recorded_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('attendance_records_session_student_unique_idx').on(
      table.sessionId,
      table.studentUserId,
    ),
    index('attendance_records_institution_id_idx').on(table.institutionId),
    index('attendance_records_session_id_idx').on(table.sessionId),
    index('attendance_records_student_user_id_idx').on(table.studentUserId),
  ],
);

export type AttendanceRecordRow = typeof attendanceRecords.$inferSelect;
export type NewAttendanceRecordRow = typeof attendanceRecords.$inferInsert;
