import {
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { classes } from './classes';
import { institutions } from './institutions';
import { users } from './users';

export const classTeachers = pgTable(
  'class_teachers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    classId: uuid('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('class_teachers_class_user_unique').on(
      table.classId,
      table.userId,
    ),
    index('class_teachers_institution_id_idx').on(table.institutionId),
    index('class_teachers_user_id_idx').on(table.userId),
  ],
);

export type ClassTeacherRecord = typeof classTeachers.$inferSelect;
export type NewClassTeacherRecord = typeof classTeachers.$inferInsert;
