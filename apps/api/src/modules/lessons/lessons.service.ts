import { Inject, Injectable } from '@nestjs/common';
import type {
  CreateLessonInput,
  LessonSummary,
  UpdateLessonInput,
} from '@repo/api';

import type { LessonRecord } from '../../shared/database/schema';
import {
  DomainValidationError,
  EntityNotFoundError,
} from '../../shared/domain/domain-error';
import type { TenantContext } from '../../shared/tenancy/tenant-context';
import { ClassesService } from '../classes/application/classes.service';
import {
  normalizeOptionalText,
  normalizeRequiredText,
} from '../classes/domain/class.policies';
import {
  LESSONS_REPOSITORY,
  type LessonsRepositoryPort,
} from './lessons.repository';

function toLessonSummary(record: LessonRecord): LessonSummary {
  return {
    id: record.id,
    institutionId: record.institutionId,
    classId: record.classId,
    title: record.title,
    summary: record.summary,
    position: record.position,
    isPublished: record.isPublished,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class LessonsService {
  constructor(
    @Inject(LESSONS_REPOSITORY)
    private readonly lessonsRepository: LessonsRepositoryPort,
    private readonly classesService: ClassesService,
  ) {}

  async listByClass(
    tenant: TenantContext,
    classId: string,
  ): Promise<LessonSummary[]> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanAccessClass(tenant, classId);

    const rows = await this.lessonsRepository.listByClassInInstitution(
      tenant.institutionId,
      classId,
      { publishedOnly: tenant.role === 'STUDENT' },
    );

    return rows.map(toLessonSummary);
  }

  async requireLessonInInstitution(
    institutionId: string,
    lessonId: string,
  ): Promise<LessonRecord> {
    const lesson = await this.lessonsRepository.findByIdInInstitution(
      institutionId,
      lessonId,
    );
    if (!lesson) {
      throw new EntityNotFoundError('Resource not found');
    }
    return lesson;
  }

  async findById(
    tenant: TenantContext,
    lessonId: string,
  ): Promise<LessonSummary> {
    const lesson = await this.lessonsRepository.findByIdInInstitution(
      tenant.institutionId,
      lessonId,
    );
    if (!lesson) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanAccessClass(tenant, lesson.classId);

    if (tenant.role === 'STUDENT' && !lesson.isPublished) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toLessonSummary(lesson);
  }

  async create(
    tenant: TenantContext,
    classId: string,
    input: CreateLessonInput,
  ): Promise<LessonSummary> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      classId,
    );

    const title = normalizeRequiredText(input.title, 'Lesson title');
    const created = await this.lessonsRepository.createInClass({
      institutionId: tenant.institutionId,
      classId,
      title,
      summary: normalizeOptionalText(input.summary),
      isPublished: input.isPublished ?? false,
    });

    return toLessonSummary(created);
  }

  async update(
    tenant: TenantContext,
    lessonId: string,
    input: UpdateLessonInput,
  ): Promise<LessonSummary> {
    const nextTitle =
      input.title !== undefined
        ? normalizeRequiredText(input.title, 'Lesson title')
        : undefined;
    const nextSummary =
      input.summary !== undefined
        ? normalizeOptionalText(input.summary)
        : undefined;
    const nextIsPublished = input.isPublished;

    if (
      nextTitle === undefined &&
      nextSummary === undefined &&
      nextIsPublished === undefined
    ) {
      throw new DomainValidationError(
        'Provide at least one lesson field to update',
      );
    }

    const existing = await this.lessonsRepository.findByIdInInstitution(
      tenant.institutionId,
      lessonId,
    );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      existing.classId,
    );

    const updated = await this.lessonsRepository.updateInInstitution(
      tenant.institutionId,
      lessonId,
      {
        title: nextTitle,
        summary: nextSummary,
        isPublished: nextIsPublished,
      },
    );
    if (!updated) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toLessonSummary(updated);
  }

  async remove(tenant: TenantContext, lessonId: string): Promise<void> {
    const existing = await this.lessonsRepository.findByIdInInstitution(
      tenant.institutionId,
      lessonId,
    );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      existing.classId,
    );

    const deleted = await this.lessonsRepository.deleteInInstitution(
      tenant.institutionId,
      lessonId,
    );
    if (!deleted) {
      throw new EntityNotFoundError('Resource not found');
    }
  }

  async reorder(
    tenant: TenantContext,
    classId: string,
    lessonIds: string[],
  ): Promise<LessonSummary[]> {
    await this.classesService.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.classesService.assertActorCanManageLessonsOrEnrollments(
      tenant,
      classId,
    );

    const existing = await this.lessonsRepository.listByClassInInstitution(
      tenant.institutionId,
      classId,
    );

    const existingIds = new Set(existing.map((item) => item.id));
    const uniqueSubmitted = new Set(lessonIds);
    if (
      lessonIds.length !== existing.length ||
      uniqueSubmitted.size !== existing.length ||
      lessonIds.some((id) => !existingIds.has(id))
    ) {
      throw new DomainValidationError(
        'Reorder payload must include every lesson in the class exactly once',
      );
    }

    const reordered = await this.lessonsRepository.reorderInClass(
      tenant.institutionId,
      classId,
      lessonIds,
    );

    return reordered.map(toLessonSummary);
  }
}
