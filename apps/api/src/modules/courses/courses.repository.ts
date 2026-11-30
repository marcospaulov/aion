import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';

import { DatabaseService } from '../../shared/database/database.service';
import { isPgUniqueViolation } from '../../shared/database/pg-errors';
import { courses, type CourseRecord } from '../../shared/database/schema';
import { ConflictError } from '../../shared/domain/domain-error';
import {
  andInstitutionScope,
  withInstitutionScope,
} from '../../shared/tenancy/tenant-scope';

export const COURSES_REPOSITORY = Symbol('COURSES_REPOSITORY');

export interface CoursesRepositoryPort {
  listByInstitution(institutionId: string): Promise<CourseRecord[]>;
  findByIdInInstitution(
    institutionId: string,
    courseId: string,
  ): Promise<CourseRecord | null>;
  create(input: {
    institutionId: string;
    title: string;
    code: string | null;
    description: string | null;
  }): Promise<CourseRecord>;
  updateInInstitution(
    institutionId: string,
    courseId: string,
    input: {
      title?: string;
      code?: string | null;
      description?: string | null;
    },
  ): Promise<CourseRecord | null>;
  deleteInInstitution(
    institutionId: string,
    courseId: string,
  ): Promise<boolean>;
}

@Injectable()
export class DrizzleCoursesRepository implements CoursesRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async listByInstitution(institutionId: string): Promise<CourseRecord[]> {
    return this.databaseService.db
      .select()
      .from(courses)
      .where(withInstitutionScope(courses.institutionId, institutionId))
      .orderBy(asc(courses.title), asc(courses.createdAt));
  }

  async findByIdInInstitution(
    institutionId: string,
    courseId: string,
  ): Promise<CourseRecord | null> {
    const [row] = await this.databaseService.db
      .select()
      .from(courses)
      .where(
        andInstitutionScope(
          courses.institutionId,
          institutionId,
          eq(courses.id, courseId),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async create(input: {
    institutionId: string;
    title: string;
    code: string | null;
    description: string | null;
  }): Promise<CourseRecord> {
    try {
      const [created] = await this.databaseService.db
        .insert(courses)
        .values({
          institutionId: input.institutionId,
          title: input.title,
          code: input.code,
          description: input.description,
        })
        .returning();

      if (!created) {
        throw new Error('Failed to create course');
      }

      return created;
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictError(
          'Course code is already in use in this institution',
        );
      }
      throw error;
    }
  }

  async updateInInstitution(
    institutionId: string,
    courseId: string,
    input: {
      title?: string;
      code?: string | null;
      description?: string | null;
    },
  ): Promise<CourseRecord | null> {
    try {
      const [updated] = await this.databaseService.db
        .update(courses)
        .set({
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.code !== undefined ? { code: input.code } : {}),
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          updatedAt: new Date(),
        })
        .where(
          andInstitutionScope(
            courses.institutionId,
            institutionId,
            eq(courses.id, courseId),
          ),
        )
        .returning();

      return updated ?? null;
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictError(
          'Course code is already in use in this institution',
        );
      }
      throw error;
    }
  }

  async deleteInInstitution(
    institutionId: string,
    courseId: string,
  ): Promise<boolean> {
    const deleted = await this.databaseService.db
      .delete(courses)
      .where(
        andInstitutionScope(
          courses.institutionId,
          institutionId,
          eq(courses.id, courseId),
        ),
      )
      .returning({ id: courses.id });

    return deleted.length > 0;
  }
}
