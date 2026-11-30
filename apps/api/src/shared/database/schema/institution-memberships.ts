import { INSTITUTION_ROLES } from '@repo/api';
import {
  index,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { institutions } from './institutions';
import { users } from './users';

export const institutionRoleEnum = pgEnum(
  'institution_role',
  INSTITUTION_ROLES,
);

export const institutionMemberships = pgTable(
  'institution_memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: institutionRoleEnum('role').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('institution_memberships_institution_user_unique').on(
      table.institutionId,
      table.userId,
    ),
    index('institution_memberships_institution_id_idx').on(table.institutionId),
    index('institution_memberships_user_id_idx').on(table.userId),
  ],
);

export type InstitutionMembershipRecord =
  typeof institutionMemberships.$inferSelect;
export type NewInstitutionMembershipRecord =
  typeof institutionMemberships.$inferInsert;
