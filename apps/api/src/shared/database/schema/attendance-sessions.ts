import {
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { classes } from './classes';
import { institutions } from './institutions';
import { lessons } from './lessons';

export const attendanceSessions = pgTable(
  'attendance_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    classId: uuid('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id').references(() => lessons.id, {
      onDelete: 'set null',
    }),
    title: varchar('title', { length: 255 }).notNull(),
    sessionDate: varchar('session_date', { length: 10 }).notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('attendance_sessions_institution_id_idx').on(table.institutionId),
    index('attendance_sessions_class_id_idx').on(table.classId),
    index('attendance_sessions_institution_class_date_idx').on(
      table.institutionId,
      table.classId,
      table.sessionDate,
    ),
  ],
);

export type AttendanceSessionRecord = typeof attendanceSessions.$inferSelect;
export type NewAttendanceSessionRecord = typeof attendanceSessions.$inferInsert;
