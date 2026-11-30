import { ASSESSMENT_TYPES } from '@repo/api';
import {
  boolean,
  doublePrecision,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { classes } from './classes';
import { institutions } from './institutions';

export const assessmentTypeEnum = pgEnum('assessment_type', ASSESSMENT_TYPES);

export const assessments = pgTable(
  'assessments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    classId: uuid('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    type: assessmentTypeEnum('type').notNull(),
    description: text('description'),
    maxScore: doublePrecision('max_score').notNull(),
    weight: doublePrecision('weight').default(1).notNull(),
    dueDate: varchar('due_date', { length: 10 }),
    isPublished: boolean('is_published').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('assessments_institution_id_idx').on(table.institutionId),
    index('assessments_class_id_idx').on(table.classId),
    index('assessments_institution_class_idx').on(
      table.institutionId,
      table.classId,
    ),
  ],
);

export type AssessmentRecord = typeof assessments.$inferSelect;
export type NewAssessmentRecord = typeof assessments.$inferInsert;
