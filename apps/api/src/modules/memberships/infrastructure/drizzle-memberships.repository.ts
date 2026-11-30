import { Injectable } from '@nestjs/common';
import type { InstitutionRole } from '@repo/api';
import { asc, count, eq } from 'drizzle-orm';

import { DatabaseService } from '../../../shared/database/database.service';
import { institutionMemberships, users } from '../../../shared/database/schema';
import { ConflictError } from '../../../shared/domain/domain-error';
import {
  andInstitutionScope,
  withInstitutionScope,
} from '../../../shared/tenancy/tenant-scope';
import type { MembershipWithUser } from '../domain/membership.entity';
import type { MembershipsRepositoryPort } from '../domain/memberships.repository.port';

function isPgUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  );
}

@Injectable()
export class DrizzleMembershipsRepository implements MembershipsRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async listByInstitution(
    institutionId: string,
  ): Promise<MembershipWithUser[]> {
    return this.databaseService.db
      .select({
        id: institutionMemberships.id,
        institutionId: institutionMemberships.institutionId,
        userId: institutionMemberships.userId,
        email: users.email,
        fullName: users.fullName,
        role: institutionMemberships.role,
        createdAt: institutionMemberships.createdAt,
        updatedAt: institutionMemberships.updatedAt,
      })
      .from(institutionMemberships)
      .innerJoin(users, eq(institutionMemberships.userId, users.id))
      .where(
        withInstitutionScope(
          institutionMemberships.institutionId,
          institutionId,
        ),
      )
      .orderBy(asc(users.fullName), asc(users.email));
  }

  async findByIdInInstitution(
    institutionId: string,
    membershipId: string,
  ): Promise<MembershipWithUser | null> {
    const [row] = await this.databaseService.db
      .select({
        id: institutionMemberships.id,
        institutionId: institutionMemberships.institutionId,
        userId: institutionMemberships.userId,
        email: users.email,
        fullName: users.fullName,
        role: institutionMemberships.role,
        createdAt: institutionMemberships.createdAt,
        updatedAt: institutionMemberships.updatedAt,
      })
      .from(institutionMemberships)
      .innerJoin(users, eq(institutionMemberships.userId, users.id))
      .where(
        andInstitutionScope(
          institutionMemberships.institutionId,
          institutionId,
          eq(institutionMemberships.id, membershipId),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async findByUserInInstitution(
    institutionId: string,
    userId: string,
  ): Promise<MembershipWithUser | null> {
    const [row] = await this.databaseService.db
      .select({
        id: institutionMemberships.id,
        institutionId: institutionMemberships.institutionId,
        userId: institutionMemberships.userId,
        email: users.email,
        fullName: users.fullName,
        role: institutionMemberships.role,
        createdAt: institutionMemberships.createdAt,
        updatedAt: institutionMemberships.updatedAt,
      })
      .from(institutionMemberships)
      .innerJoin(users, eq(institutionMemberships.userId, users.id))
      .where(
        andInstitutionScope(
          institutionMemberships.institutionId,
          institutionId,
          eq(institutionMemberships.userId, userId),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async countManagers(institutionId: string): Promise<number> {
    const [result] = await this.databaseService.db
      .select({ total: count() })
      .from(institutionMemberships)
      .where(
        andInstitutionScope(
          institutionMemberships.institutionId,
          institutionId,
          eq(institutionMemberships.role, 'MANAGER'),
        ),
      );

    return Number(result?.total ?? 0);
  }

  async create(input: {
    institutionId: string;
    userId: string;
    role: InstitutionRole;
  }): Promise<MembershipWithUser> {
    try {
      const [inserted] = await this.databaseService.db
        .insert(institutionMemberships)
        .values({
          institutionId: input.institutionId,
          userId: input.userId,
          role: input.role,
        })
        .returning({ id: institutionMemberships.id });

      if (!inserted) {
        throw new Error('Failed to create membership');
      }

      const full = await this.findByIdInInstitution(
        input.institutionId,
        inserted.id,
      );
      if (!full) {
        throw new Error('Created membership could not be loaded');
      }

      return full;
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictError('User is already a member of this institution');
      }
      throw error;
    }
  }

  async updateRole(input: {
    institutionId: string;
    membershipId: string;
    role: InstitutionRole;
  }): Promise<MembershipWithUser | null> {
    const [updated] = await this.databaseService.db
      .update(institutionMemberships)
      .set({
        role: input.role,
        updatedAt: new Date(),
      })
      .where(
        andInstitutionScope(
          institutionMemberships.institutionId,
          input.institutionId,
          eq(institutionMemberships.id, input.membershipId),
        ),
      )
      .returning({ id: institutionMemberships.id });

    if (!updated) {
      return null;
    }

    return this.findByIdInInstitution(input.institutionId, updated.id);
  }

  async deleteInInstitution(
    institutionId: string,
    membershipId: string,
  ): Promise<boolean> {
    const deleted = await this.databaseService.db
      .delete(institutionMemberships)
      .where(
        andInstitutionScope(
          institutionMemberships.institutionId,
          institutionId,
          eq(institutionMemberships.id, membershipId),
        ),
      )
      .returning({ id: institutionMemberships.id });

    return deleted.length > 0;
  }
}
