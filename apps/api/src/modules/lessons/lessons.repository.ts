import { Injectable } from '@nestjs/common';
import { asc, eq, max } from 'drizzle-orm';

import { DatabaseService } from '../../shared/database/database.service';
import { lessons, type LessonRecord } from '../../shared/database/schema';
import { andInstitutionScope } from '../../shared/tenancy/tenant-scope';

export const LESSONS_REPOSITORY = Symbol('LESSONS_REPOSITORY');

export interface LessonsRepositoryPort {
  listByClassInInstitution(
    institutionId: string,
    classId: string,
    options?: { publishedOnly?: boolean },
  ): Promise<LessonRecord[]>;
  findByIdInInstitution(
    institutionId: string,
    lessonId: string,
  ): Promise<LessonRecord | null>;
  createInClass(input: {
    institutionId: string;
    classId: string;
    title: string;
    summary: string | null;
    isPublished: boolean;
  }): Promise<LessonRecord>;
  updateInInstitution(
    institutionId: string,
    lessonId: string,
    input: {
      title?: string;
      summary?: string | null;
      isPublished?: boolean;
    },
  ): Promise<LessonRecord | null>;
  deleteInInstitution(
    institutionId: string,
    lessonId: string,
  ): Promise<boolean>;
  reorderInClass(
    institutionId: string,
    classId: string,
    lessonIds: string[],
  ): Promise<LessonRecord[]>;
}

@Injectable()
export class DrizzleLessonsRepository implements LessonsRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async listByClassInInstitution(
    institutionId: string,
    classId: string,
    options?: { publishedOnly?: boolean },
  ): Promise<LessonRecord[]> {
    return this.databaseService.db
      .select()
      .from(lessons)
      .where(
        andInstitutionScope(
          lessons.institutionId,
          institutionId,
          eq(lessons.classId, classId),
          options?.publishedOnly ? eq(lessons.isPublished, true) : undefined,
        ),
      )
      .orderBy(asc(lessons.position), asc(lessons.createdAt));
  }

  async findByIdInInstitution(
    institutionId: string,
    lessonId: string,
  ): Promise<LessonRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(lessons)
      .where(
        andInstitutionScope(
          lessons.institutionId,
          institutionId,
          eq(lessons.id, lessonId),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async createInClass(input: {
    institutionId: string;
    classId: string;
    title: string;
    summary: string | null;
    isPublished: boolean;
  }): Promise<LessonRecord> {
    return this.databaseService.db.transaction(async (tx) => {
      const [maxRow] = await tx
        .select({ maxPosition: max(lessons.position) })
        .from(lessons)
        .where(
          andInstitutionScope(
            lessons.institutionId,
            input.institutionId,
            eq(lessons.classId, input.classId),
          ),
        );

      const nextPosition =
        maxRow?.maxPosition !== null && maxRow?.maxPosition !== undefined
          ? Number(maxRow.maxPosition) + 1
          : 0;

      const [created] = await tx
        .insert(lessons)
        .values({
          institutionId: input.institutionId,
          classId: input.classId,
          title: input.title,
          summary: input.summary,
          position: nextPosition,
          isPublished: input.isPublished,
        })
        .returning();

      if (!created) {
        throw new Error('Failed to create lesson');
      }

      return created;
    });
  }

  async updateInInstitution(
    institutionId: string,
    lessonId: string,
    input: {
      title?: string;
      summary?: string | null;
      isPublished?: boolean;
    },
  ): Promise<LessonRecord | null> {
    const [updated] = await this.databaseService.db
      .update(lessons)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.summary !== undefined ? { summary: input.summary } : {}),
        ...(input.isPublished !== undefined
          ? { isPublished: input.isPublished }
          : {}),
        updatedAt: new Date(),
      })
      .where(
        andInstitutionScope(
          lessons.institutionId,
          institutionId,
          eq(lessons.id, lessonId),
        ),
      )
      .returning();

    return updated ?? null;
  }

  async deleteInInstitution(
    institutionId: string,
    lessonId: string,
  ): Promise<boolean> {
    return this.databaseService.db.transaction(async (tx) => {
      const [deleted] = await tx
        .delete(lessons)
        .where(
          andInstitutionScope(
            lessons.institutionId,
            institutionId,
            eq(lessons.id, lessonId),
          ),
        )
        .returning({ id: lessons.id, classId: lessons.classId });

      if (!deleted) {
        return false;
      }

      const remaining = await tx
        .select({ id: lessons.id, position: lessons.position })
        .from(lessons)
        .where(
          andInstitutionScope(
            lessons.institutionId,
            institutionId,
            eq(lessons.classId, deleted.classId),
          ),
        )
        .orderBy(asc(lessons.position), asc(lessons.createdAt));

      const now = new Date();
      for (const [index, item] of remaining.entries()) {
        if (item.position !== index) {
          await tx
            .update(lessons)
            .set({ position: index, updatedAt: now })
            .where(
              andInstitutionScope(
                lessons.institutionId,
                institutionId,
                eq(lessons.id, item.id),
              ),
            );
        }
      }

      return true;
    });
  }

  async reorderInClass(
    institutionId: string,
    classId: string,
    lessonIds: string[],
  ): Promise<LessonRecord[]> {
    return this.databaseService.db.transaction(async (tx) => {
      const now = new Date();
      for (const [index, lessonId] of lessonIds.entries()) {
        await tx
          .update(lessons)
          .set({ position: index, updatedAt: now })
          .where(
            andInstitutionScope(
              lessons.institutionId,
              institutionId,
              eq(lessons.classId, classId),
              eq(lessons.id, lessonId),
            ),
          );
      }

      return tx
        .select()
        .from(lessons)
        .where(
          andInstitutionScope(
            lessons.institutionId,
            institutionId,
            eq(lessons.classId, classId),
          ),
        )
        .orderBy(asc(lessons.position), asc(lessons.createdAt));
    });
  }
}
