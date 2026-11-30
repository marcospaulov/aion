import { Inject, Injectable } from '@nestjs/common';
import type {
  CourseSummary,
  CreateCourseInput,
  UpdateCourseInput,
} from '@repo/api';

import type { CourseRecord } from '../../shared/database/schema';
import {
  DomainValidationError,
  EntityNotFoundError,
} from '../../shared/domain/domain-error';
import type { TenantContext } from '../../shared/tenancy/tenant-context';
import {
  COURSES_REPOSITORY,
  type CoursesRepositoryPort,
} from './courses.repository';

function normalizeOptionalText(
  value: string | null | undefined,
): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeOptionalCode(
  value: string | null | undefined,
): string | null {
  const normalized = normalizeOptionalText(value);
  return normalized ? normalized.toUpperCase() : null;
}

function toCourseSummary(record: CourseRecord): CourseSummary {
  return {
    id: record.id,
    institutionId: record.institutionId,
    title: record.title,
    code: record.code,
    description: record.description,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class CoursesService {
  constructor(
    @Inject(COURSES_REPOSITORY)
    private readonly coursesRepository: CoursesRepositoryPort,
  ) {}

  async list(tenant: TenantContext): Promise<CourseSummary[]> {
    const rows = await this.coursesRepository.listByInstitution(
      tenant.institutionId,
    );
    return rows.map(toCourseSummary);
  }

  async findById(
    tenant: TenantContext,
    courseId: string,
  ): Promise<CourseSummary> {
    const course = await this.coursesRepository.findByIdInInstitution(
      tenant.institutionId,
      courseId,
    );
    if (!course) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toCourseSummary(course);
  }

  async create(
    tenant: TenantContext,
    input: CreateCourseInput,
  ): Promise<CourseSummary> {
    const title = input.title.trim();
    if (!title) {
      throw new DomainValidationError('Course title is required');
    }

    const created = await this.coursesRepository.create({
      institutionId: tenant.institutionId,
      title,
      code: normalizeOptionalCode(input.code),
      description: normalizeOptionalText(input.description),
    });

    return toCourseSummary(created);
  }

  async update(
    tenant: TenantContext,
    courseId: string,
    input: UpdateCourseInput,
  ): Promise<CourseSummary> {
    const nextTitle =
      input.title !== undefined ? input.title.trim() : undefined;
    if (nextTitle !== undefined && !nextTitle) {
      throw new DomainValidationError('Course title cannot be empty');
    }

    const nextCode =
      input.code !== undefined ? normalizeOptionalCode(input.code) : undefined;
    const nextDescription =
      input.description !== undefined
        ? normalizeOptionalText(input.description)
        : undefined;

    if (
      nextTitle === undefined &&
      nextCode === undefined &&
      nextDescription === undefined
    ) {
      throw new DomainValidationError(
        'Provide at least one course field to update',
      );
    }

    const updated = await this.coursesRepository.updateInInstitution(
      tenant.institutionId,
      courseId,
      {
        title: nextTitle,
        code: nextCode,
        description: nextDescription,
      },
    );
    if (!updated) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toCourseSummary(updated);
  }

  async remove(tenant: TenantContext, courseId: string): Promise<void> {
    const deleted = await this.coursesRepository.deleteInInstitution(
      tenant.institutionId,
      courseId,
    );
    if (!deleted) {
      throw new EntityNotFoundError('Resource not found');
    }
  }
}
