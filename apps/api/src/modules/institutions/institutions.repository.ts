import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import { DatabaseService } from '../../shared/database/database.service';
import {
  institutionMemberships,
  type InstitutionRecord,
  institutions,
} from '../../shared/database/schema';
import { ConflictError } from '../../shared/domain/domain-error';

export const INSTITUTIONS_REPOSITORY = Symbol('INSTITUTIONS_REPOSITORY');

export interface InstitutionsRepositoryPort {
  findById(id: string): Promise<InstitutionRecord | null>;
  findBySlug(slug: string): Promise<InstitutionRecord | null>;
  createWithManager(input: {
    name: string;
    slug: string;
    creatorUserId: string;
  }): Promise<InstitutionRecord>;
  updateById(
    id: string,
    input: { name?: string; slug?: string },
  ): Promise<InstitutionRecord | null>;
}

function isPgUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  );
}

@Injectable()
export class DrizzleInstitutionsRepository implements InstitutionsRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async findById(id: string): Promise<InstitutionRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(institutions)
      .where(eq(institutions.id, id))
      .limit(1);

    return row ?? null;
  }

  async findBySlug(slug: string): Promise<InstitutionRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(institutions)
      .where(eq(institutions.slug, slug))
      .limit(1);

    return row ?? null;
  }

  async createWithManager(input: {
    name: string;
    slug: string;
    creatorUserId: string;
  }): Promise<InstitutionRecord> {
    try {
      return await this.databaseService.db.transaction(async (tx) => {
        const [institution] = await tx
          .insert(institutions)
          .values({
            name: input.name,
            slug: input.slug,
          })
          .returning();

        if (!institution) {
          throw new Error('Failed to create institution');
        }

        await tx.insert(institutionMemberships).values({
          institutionId: institution.id,
          userId: input.creatorUserId,
          role: 'MANAGER',
        });

        return institution;
      });
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictError('Institution slug is already in use');
      }
      throw error;
    }
  }

  async updateById(
    id: string,
    input: { name?: string; slug?: string },
  ): Promise<InstitutionRecord | null> {
    try {
      const [updated] = await this.databaseService.db
        .update(institutions)
        .set({
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.slug !== undefined ? { slug: input.slug } : {}),
          updatedAt: new Date(),
        })
        .where(eq(institutions.id, id))
        .returning();

      return updated ?? null;
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictError('Institution slug is already in use');
      }
      throw error;
    }
  }
}
