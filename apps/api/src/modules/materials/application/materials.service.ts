import { Inject, Injectable } from '@nestjs/common';
import type {
  CreateMaterialInput,
  MaterialSummary,
  UpdateMaterialInput,
} from '@repo/api';

import type {
  LessonRecord,
  MaterialRecord,
} from '../../../shared/database/schema';
import {
  DomainValidationError,
  EntityNotFoundError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import { ClassesService } from '../../classes/application/classes.service';
import { LessonsService } from '../../lessons/lessons.service';
import {
  validateMaterialCreatePayload,
  validateMaterialUpdatePayload,
} from '../domain/material.policies';
import {
  MATERIALS_REPOSITORY,
  type MaterialsRepositoryPort,
} from '../domain/materials.repository.port';

function toMaterialSummary(record: MaterialRecord): MaterialSummary {
  return {
    id: record.id,
    institutionId: record.institutionId,
    lessonId: record.lessonId,
    type: record.type,
    title: record.title,
    contentMarkdown: record.contentMarkdown,
    externalUrl: record.externalUrl,
    youtubeVideoId: record.youtubeVideoId,
    position: record.position,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class MaterialsService {
  constructor(
    @Inject(MATERIALS_REPOSITORY)
    private readonly materialsRepository: MaterialsRepositoryPort,
    private readonly lessonsService: LessonsService,
    private readonly classesService: ClassesService,
  ) {}

  private requireLessonInInstitution(
    institutionId: string,
    lessonId: string,
  ): Promise<LessonRecord> {
    return this.lessonsService.requireLessonInInstitution(
      institutionId,
      lessonId,
    );
  }

  private async assertActorCanReadLesson(
    tenant: TenantContext,
    lesson: LessonRecord,
  ): Promise<void> {
    await this.classesService.assertActorCanAccessClass(tenant, lesson.classId);
    if (tenant.role === 'STUDENT' && !lesson.isPublished) {
      throw new EntityNotFoundError('Resource not found');
    }
  }

  async listByLesson(
    tenant: TenantContext,
    lessonId: string,
  ): Promise<MaterialSummary[]> {
    const lesson = await this.requireLessonInInstitution(
      tenant.institutionId,
      lessonId,
    );
    await this.assertActorCanReadLesson(tenant, lesson);

    const rows = await this.materialsRepository.listByLessonInInstitution(
      tenant.institutionId,
      lessonId,
    );
    return rows.map(toMaterialSummary);
  }

  async findById(
    tenant: TenantContext,
    materialId: string,
  ): Promise<MaterialSummary> {
    const material = await this.materialsRepository.findByIdInInstitution(
      tenant.institutionId,
      materialId,
    );
    if (!material) {
      throw new EntityNotFoundError('Resource not found');
    }

    const lesson = await this.requireLessonInInstitution(
      tenant.institutionId,
      material.lessonId,
    );
    await this.assertActorCanReadLesson(tenant, lesson);

    return toMaterialSummary(material);
  }

  async create(
    tenant: TenantContext,
    lessonId: string,
    input: CreateMaterialInput,
  ): Promise<MaterialSummary> {
    const lesson = await this.requireLessonInInstitution(
      tenant.institutionId,
      lessonId,
    );
    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      lesson.classId,
    );

    const normalized = validateMaterialCreatePayload(input);
    const created = await this.materialsRepository.createInLesson({
      institutionId: tenant.institutionId,
      lessonId,
      ...normalized,
    });

    return toMaterialSummary(created);
  }

  async update(
    tenant: TenantContext,
    materialId: string,
    input: UpdateMaterialInput,
  ): Promise<MaterialSummary> {
    const existing = await this.materialsRepository.findByIdInInstitution(
      tenant.institutionId,
      materialId,
    );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    const lesson = await this.requireLessonInInstitution(
      tenant.institutionId,
      existing.lessonId,
    );
    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      lesson.classId,
    );

    const normalized = validateMaterialUpdatePayload(existing, input);
    const updated = await this.materialsRepository.updateInInstitution(
      tenant.institutionId,
      materialId,
      normalized,
    );
    if (!updated) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toMaterialSummary(updated);
  }

  async remove(tenant: TenantContext, materialId: string): Promise<void> {
    const existing = await this.materialsRepository.findByIdInInstitution(
      tenant.institutionId,
      materialId,
    );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    const lesson = await this.requireLessonInInstitution(
      tenant.institutionId,
      existing.lessonId,
    );
    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      lesson.classId,
    );

    const deleted = await this.materialsRepository.deleteInInstitution(
      tenant.institutionId,
      materialId,
    );
    if (!deleted) {
      throw new EntityNotFoundError('Resource not found');
    }
  }

  async reorder(
    tenant: TenantContext,
    lessonId: string,
    materialIds: string[],
  ): Promise<MaterialSummary[]> {
    const lesson = await this.requireLessonInInstitution(
      tenant.institutionId,
      lessonId,
    );
    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      lesson.classId,
    );

    const existing = await this.materialsRepository.listByLessonInInstitution(
      tenant.institutionId,
      lessonId,
    );

    const existingIds = new Set(existing.map((item) => item.id));
    const uniqueSubmitted = new Set(materialIds);
    if (
      materialIds.length !== existing.length ||
      uniqueSubmitted.size !== existing.length ||
      materialIds.some((id) => !existingIds.has(id))
    ) {
      throw new DomainValidationError(
        'Reorder payload must include every material in the lesson exactly once',
      );
    }

    const reordered = await this.materialsRepository.reorderInLesson(
      tenant.institutionId,
      lessonId,
      materialIds,
    );

    return reordered.map(toMaterialSummary);
  }
}
