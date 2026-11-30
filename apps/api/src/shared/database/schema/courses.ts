import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { institutions } from './institutions';

export const courses = pgTable(
  'courses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    code: varchar('code', { length: 64 }),
    description: text('description'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('courses_institution_id_idx').on(table.institutionId),
    uniqueIndex('courses_institution_code_unique').on(
      table.institutionId,
      table.code,
    ),
  ],
);

export type CourseRecord = typeof courses.$inferSelect;
export type NewCourseRecord = typeof courses.$inferInsert;
