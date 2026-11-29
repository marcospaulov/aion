import { relations } from 'drizzle-orm';

import { institutionMemberships } from './institution-memberships';
import { institutions } from './institutions';
import { users } from './users';

export const institutionsRelations = relations(institutions, ({ many }) => ({
  memberships: many(institutionMemberships),
}));

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(institutionMemberships),
}));

export const institutionMembershipsRelations = relations(
  institutionMemberships,
  ({ one }) => ({
    institution: one(institutions, {
      fields: [institutionMemberships.institutionId],
      references: [institutions.id],
    }),
    user: one(users, {
      fields: [institutionMemberships.userId],
      references: [users.id],
    }),
  }),
);
