import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { classes } from './classes';
import { institutions } from './institutions';

export const lessons = pgTable(
  'lessons',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    classId: uuid('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    summary: text('summary'),
    position: integer('position').default(0).notNull(),
    isPublished: boolean('is_published').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('lessons_institution_id_idx').on(table.institutionId),
    index('lessons_class_id_idx').on(table.classId),
    index('lessons_class_position_idx').on(table.classId, table.position),
  ],
);

export type LessonRecord = typeof lessons.$inferSelect;
export type NewLessonRecord = typeof lessons.$inferInsert;
