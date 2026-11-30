import {
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { courses } from './courses';
import { institutions } from './institutions';

export const classes = pgTable(
  'classes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    term: varchar('term', { length: 100 }),
    description: text('description'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('classes_institution_id_idx').on(table.institutionId),
    index('classes_course_id_idx').on(table.courseId),
    index('classes_institution_course_idx').on(
      table.institutionId,
      table.courseId,
    ),
  ],
);

export type ClassRecord = typeof classes.$inferSelect;
export type NewClassRecord = typeof classes.$inferInsert;
