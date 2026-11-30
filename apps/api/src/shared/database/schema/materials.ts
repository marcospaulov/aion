import { MATERIAL_TYPES } from '@repo/api';
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { institutions } from './institutions';
import { lessons } from './lessons';

export const materialTypeEnum = pgEnum('material_type', MATERIAL_TYPES);

export const materials = pgTable(
  'materials',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    type: materialTypeEnum('type').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    contentMarkdown: text('content_markdown'),
    externalUrl: text('external_url'),
    youtubeVideoId: text('youtube_video_id'),
    position: integer('position').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('materials_institution_id_idx').on(table.institutionId),
    index('materials_lesson_id_idx').on(table.lessonId),
    index('materials_institution_lesson_position_idx').on(
      table.institutionId,
      table.lessonId,
      table.position,
    ),
  ],
);

export type MaterialRecord = typeof materials.$inferSelect;
export type NewMaterialRecord = typeof materials.$inferInsert;
