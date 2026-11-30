import { Injectable } from '@nestjs/common';
import type { MaterialType } from '@repo/api';
import { asc, eq, max } from 'drizzle-orm';

import { DatabaseService } from '../../../shared/database/database.service';
import {
  materials,
  type MaterialRecord,
} from '../../../shared/database/schema';
import { andInstitutionScope } from '../../../shared/tenancy/tenant-scope';
import type { MaterialsRepositoryPort } from '../domain/materials.repository.port';

@Injectable()
export class DrizzleMaterialsRepository implements MaterialsRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async listByLessonInInstitution(
    institutionId: string,
    lessonId: string,
  ): Promise<MaterialRecord[]> {
    return this.databaseService.db
      .select()
      .from(materials)
      .where(
        andInstitutionScope(
          materials.institutionId,
          institutionId,
          eq(materials.lessonId, lessonId),
        ),
      )
      .orderBy(asc(materials.position), asc(materials.createdAt));
  }

  async findByIdInInstitution(
    institutionId: string,
    materialId: string,
  ): Promise<MaterialRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(materials)
      .where(
        andInstitutionScope(
          materials.institutionId,
          institutionId,
          eq(materials.id, materialId),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async createInLesson(input: {
    institutionId: string;
    lessonId: string;
    type: MaterialType;
    title: string;
    contentMarkdown: string | null;
    externalUrl: string | null;
    youtubeVideoId: string | null;
  }): Promise<MaterialRecord> {
    return this.databaseService.db.transaction(async (tx) => {
      const [maxRow] = await tx
        .select({ maxPosition: max(materials.position) })
        .from(materials)
        .where(
          andInstitutionScope(
            materials.institutionId,
            input.institutionId,
            eq(materials.lessonId, input.lessonId),
          ),
        );

      const nextPosition =
        maxRow?.maxPosition !== null && maxRow?.maxPosition !== undefined
          ? Number(maxRow.maxPosition) + 1
          : 0;

      const [created] = await tx
        .insert(materials)
        .values({
          institutionId: input.institutionId,
          lessonId: input.lessonId,
          type: input.type,
          title: input.title,
          contentMarkdown: input.contentMarkdown,
          externalUrl: input.externalUrl,
          youtubeVideoId: input.youtubeVideoId,
          position: nextPosition,
        })
        .returning();

      if (!created) {
        throw new Error('Failed to create material');
      }

      return created;
    });
  }

  async updateInInstitution(
    institutionId: string,
    materialId: string,
    input: {
      type?: MaterialType;
      title?: string;
      contentMarkdown?: string | null;
      externalUrl?: string | null;
      youtubeVideoId?: string | null;
    },
  ): Promise<MaterialRecord | null> {
    const [updated] = await this.databaseService.db
      .update(materials)
      .set({
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.contentMarkdown !== undefined
          ? { contentMarkdown: input.contentMarkdown }
          : {}),
        ...(input.externalUrl !== undefined
          ? { externalUrl: input.externalUrl }
          : {}),
        ...(input.youtubeVideoId !== undefined
          ? { youtubeVideoId: input.youtubeVideoId }
          : {}),
        updatedAt: new Date(),
      })
      .where(
        andInstitutionScope(
          materials.institutionId,
          institutionId,
          eq(materials.id, materialId),
        ),
      )
      .returning();

    return updated ?? null;
  }

  async deleteInInstitution(
    institutionId: string,
    materialId: string,
  ): Promise<boolean> {
    return this.databaseService.db.transaction(async (tx) => {
      const [deleted] = await tx
        .delete(materials)
        .where(
          andInstitutionScope(
            materials.institutionId,
            institutionId,
            eq(materials.id, materialId),
          ),
        )
        .returning({ id: materials.id, lessonId: materials.lessonId });

      if (!deleted) {
        return false;
      }

      const remaining = await tx
        .select({ id: materials.id, position: materials.position })
        .from(materials)
        .where(
          andInstitutionScope(
            materials.institutionId,
            institutionId,
            eq(materials.lessonId, deleted.lessonId),
          ),
        )
        .orderBy(asc(materials.position), asc(materials.createdAt));

      const now = new Date();
      for (const [index, item] of remaining.entries()) {
        if (item.position !== index) {
          await tx
            .update(materials)
            .set({ position: index, updatedAt: now })
            .where(
              andInstitutionScope(
                materials.institutionId,
                institutionId,
                eq(materials.id, item.id),
              ),
            );
        }
      }

      return true;
    });
  }

  async reorderInLesson(
    institutionId: string,
    lessonId: string,
    materialIds: string[],
  ): Promise<MaterialRecord[]> {
    return this.databaseService.db.transaction(async (tx) => {
      const now = new Date();
      for (const [index, materialId] of materialIds.entries()) {
        await tx
          .update(materials)
          .set({ position: index, updatedAt: now })
          .where(
            andInstitutionScope(
              materials.institutionId,
              institutionId,
              eq(materials.lessonId, lessonId),
              eq(materials.id, materialId),
            ),
          );
      }

      return tx
        .select()
        .from(materials)
        .where(
          andInstitutionScope(
            materials.institutionId,
            institutionId,
            eq(materials.lessonId, lessonId),
          ),
        )
        .orderBy(asc(materials.position), asc(materials.createdAt));
    });
  }
}
