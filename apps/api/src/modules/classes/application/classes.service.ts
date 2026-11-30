import { Inject, Injectable } from '@nestjs/common';
import type { ClassSummary } from '@repo/api';

import {
  DomainValidationError,
  EntityNotFoundError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import { CoursesService } from '../../courses/courses.service';
import type {
  ClassWithCourse,
  CreateClassCommand,
  UpdateClassCommand,
} from '../domain/class.entity';
import {
  assertCanAccessClass,
  normalizeOptionalText,
  normalizeRequiredText,
} from '../domain/class.policies';
import {
  CLASSES_REPOSITORY,
  type ClassesRepositoryPort,
} from '../domain/classes.repository.port';

function toClassSummary(record: ClassWithCourse): ClassSummary {
  return {
    id: record.id,
    institutionId: record.institutionId,
    courseId: record.courseId,
    courseTitle: record.courseTitle,
    courseCode: record.courseCode,
    name: record.name,
    term: record.term,
    description: record.description,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class ClassesService {
  constructor(
    @Inject(CLASSES_REPOSITORY)
    private readonly classesRepository: ClassesRepositoryPort,
    private readonly coursesService: CoursesService,
  ) {}

  async list(
    tenant: TenantContext,
    courseId?: string,
  ): Promise<ClassSummary[]> {
    const normalizedCourseId = courseId?.trim() || undefined;

    if (tenant.role === 'MANAGER') {
      const rows = await this.classesRepository.listByInstitution(
        tenant.institutionId,
        normalizedCourseId,
      );
      return rows.map(toClassSummary);
    }

    if (tenant.role === 'TEACHER') {
      const rows = await this.classesRepository.listAssignedToTeacher(
        tenant.institutionId,
        tenant.userId,
        normalizedCourseId,
      );
      return rows.map(toClassSummary);
    }

    const rows = await this.classesRepository.listEnrolledForStudent(
      tenant.institutionId,
      tenant.userId,
      normalizedCourseId,
    );
    return rows.map(toClassSummary);
  }

  async findById(
    tenant: TenantContext,
    classId: string,
  ): Promise<ClassSummary> {
    const classItem = await this.requireClassInInstitution(
      tenant.institutionId,
      classId,
    );
    await this.assertActorCanAccessClass(tenant, classItem.id);
    return toClassSummary(classItem);
  }

  async create(
    tenant: TenantContext,
    command: CreateClassCommand,
  ): Promise<ClassSummary> {
    const courseId = normalizeRequiredText(command.courseId, 'Course ID');
    const name = normalizeRequiredText(command.name, 'Class name');

    await this.requireCourseInInstitution(tenant, courseId);

    const created = await this.classesRepository.create({
      institutionId: tenant.institutionId,
      courseId,
      name,
      term: normalizeOptionalText(command.term),
      description: normalizeOptionalText(command.description),
    });

    return toClassSummary(created);
  }

  async update(
    tenant: TenantContext,
    classId: string,
    command: UpdateClassCommand,
  ): Promise<ClassSummary> {
    const nextCourseId =
      command.courseId !== undefined
        ? normalizeRequiredText(command.courseId, 'Course ID')
        : undefined;
    const nextName =
      command.name !== undefined
        ? normalizeRequiredText(command.name, 'Class name')
        : undefined;
    const nextTerm =
      command.term !== undefined
        ? normalizeOptionalText(command.term)
        : undefined;
    const nextDescription =
      command.description !== undefined
        ? normalizeOptionalText(command.description)
        : undefined;

    if (
      nextCourseId === undefined &&
      nextName === undefined &&
      nextTerm === undefined &&
      nextDescription === undefined
    ) {
      throw new DomainValidationError(
        'Provide at least one class field to update',
      );
    }

    await this.requireClassInInstitution(tenant.institutionId, classId);

    if (nextCourseId !== undefined) {
      await this.requireCourseInInstitution(tenant, nextCourseId);
    }

    const updated = await this.classesRepository.updateInInstitution(
      tenant.institutionId,
      classId,
      {
        courseId: nextCourseId,
        name: nextName,
        term: nextTerm,
        description: nextDescription,
      },
    );
    if (!updated) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toClassSummary(updated);
  }

  async remove(tenant: TenantContext, classId: string): Promise<void> {
    const deleted = await this.classesRepository.deleteInInstitution(
      tenant.institutionId,
      classId,
    );
    if (!deleted) {
      throw new EntityNotFoundError('Resource not found');
    }
  }

  async requireClassInInstitution(
    institutionId: string,
    classId: string,
  ): Promise<ClassWithCourse> {
    const classItem = await this.classesRepository.findByIdInInstitution(
      institutionId,
      classId,
    );
    if (!classItem) {
      throw new EntityNotFoundError('Resource not found');
    }
    return classItem;
  }

  async assertActorCanAccessClass(
    tenant: TenantContext,
    classId: string,
  ): Promise<void> {
    if (tenant.role === 'MANAGER') {
      return;
    }

    const [isTeacher, isStudent] = await Promise.all([
      tenant.role === 'TEACHER'
        ? this.classesRepository.isTeacherAssigned(
            tenant.institutionId,
            classId,
            tenant.userId,
          )
        : Promise.resolve(false),
      tenant.role === 'STUDENT'
        ? this.classesRepository.isStudentEnrolled(
            tenant.institutionId,
            classId,
            tenant.userId,
          )
        : Promise.resolve(false),
    ]);

    assertCanAccessClass(tenant.role, isTeacher, isStudent);
  }

  private async requireCourseInInstitution(
    tenant: TenantContext,
    courseId: string,
  ): Promise<void> {
    try {
      await this.coursesService.findById(tenant, courseId);
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        throw new EntityNotFoundError('Course not found');
      }
      throw error;
    }
  }
}
