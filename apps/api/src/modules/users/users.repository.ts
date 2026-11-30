import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import type { UserMembershipSummary } from '@repo/api';
import { eq } from 'drizzle-orm';

import type { AuthenticatedClerkUser } from '../../shared/auth/auth.types';
import { DatabaseService } from '../../shared/database/database.service';
import {
  institutionMemberships,
  institutions,
  type UserRecord,
  users,
} from '../../shared/database/schema';

export const USERS_REPOSITORY = Symbol('USERS_REPOSITORY');

export interface UsersRepositoryPort {
  findByClerkUserId(clerkUserId: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  upsertFromClerkIdentity(
    identity: AuthenticatedClerkUser,
  ): Promise<UserRecord>;
  createPendingUser(email: string, fullName: string): Promise<UserRecord>;
  findMembershipsForUser(userId: string): Promise<UserMembershipSummary[]>;
}

@Injectable()
export class DrizzleUsersRepository implements UsersRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async findByClerkUserId(clerkUserId: string): Promise<UserRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(users)
      .where(eq(users.clerkUserId, clerkUserId))
      .limit(1);

    return row ?? null;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const [row] = await this.databaseService.db
      .select()
      .from(users)
      .where(eq(users.email, normalized))
      .limit(1);

    return row ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return row ?? null;
  }

  async upsertFromClerkIdentity(
    identity: AuthenticatedClerkUser,
  ): Promise<UserRecord> {
    const normalizedEmail = identity.email.trim().toLowerCase();
    const normalizedName = identity.fullName.trim() || normalizedEmail;
    const now = new Date();

    const existingByClerk = await this.findByClerkUserId(identity.clerkUserId);
    if (existingByClerk) {
      if (
        existingByClerk.email === normalizedEmail &&
        existingByClerk.fullName === normalizedName
      ) {
        return existingByClerk;
      }

      const [updated] = await this.databaseService.db
        .update(users)
        .set({
          email: normalizedEmail,
          fullName: normalizedName,
          updatedAt: now,
        })
        .where(eq(users.id, existingByClerk.id))
        .returning();

      return updated ?? existingByClerk;
    }

    const existingByEmail = await this.findByEmail(normalizedEmail);
    if (existingByEmail && existingByEmail.clerkUserId.startsWith('pending:')) {
      const [claimed] = await this.databaseService.db
        .update(users)
        .set({
          clerkUserId: identity.clerkUserId,
          fullName: normalizedName,
          updatedAt: now,
        })
        .where(eq(users.id, existingByEmail.id))
        .returning();

      if (claimed) {
        return claimed;
      }
    }

    const [created] = await this.databaseService.db
      .insert(users)
      .values({
        clerkUserId: identity.clerkUserId,
        email: normalizedEmail,
        fullName: normalizedName,
      })
      .onConflictDoUpdate({
        target: users.clerkUserId,
        set: {
          email: normalizedEmail,
          fullName: normalizedName,
          updatedAt: now,
        },
      })
      .returning();

    if (!created) {
      throw new Error('Failed to upsert authenticated user');
    }

    return created;
  }

  async createPendingUser(
    email: string,
    fullName: string,
  ): Promise<UserRecord> {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName =
      fullName.trim() || normalizedEmail.split('@')[0] || normalizedEmail;

    const [created] = await this.databaseService.db
      .insert(users)
      .values({
        clerkUserId: `pending:${randomUUID()}`,
        email: normalizedEmail,
        fullName: normalizedName,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create pending user');
    }

    return created;
  }

  async findMembershipsForUser(
    userId: string,
  ): Promise<UserMembershipSummary[]> {
    const rows = await this.databaseService.db
      .select({
        id: institutionMemberships.id,
        institutionId: institutions.id,
        institutionName: institutions.name,
        institutionSlug: institutions.slug,
        role: institutionMemberships.role,
      })
      .from(institutionMemberships)
      .innerJoin(
        institutions,
        eq(institutionMemberships.institutionId, institutions.id),
      )
      .where(eq(institutionMemberships.userId, userId));

    return rows;
  }
}
