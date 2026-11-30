import {
  doublePrecision,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { assessments } from './assessments';
import { institutions } from './institutions';
import { users } from './users';

export const grades = pgTable(
  'grades',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    assessmentId: uuid('assessment_id')
      .notNull()
      .references(() => assessments.id, { onDelete: 'cascade' }),
    studentUserId: uuid('student_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    score: doublePrecision('score').notNull(),
    feedback: text('feedback'),
    gradedByUserId: uuid('graded_by_user_id').references(() => users.id, {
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
    uniqueIndex('grades_assessment_student_unique_idx').on(
      table.assessmentId,
      table.studentUserId,
    ),
    index('grades_institution_id_idx').on(table.institutionId),
    index('grades_assessment_id_idx').on(table.assessmentId),
    index('grades_student_user_id_idx').on(table.studentUserId),
  ],
);

export type GradeRecord = typeof grades.$inferSelect;
export type NewGradeRecord = typeof grades.$inferInsert;
