import { Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';

import { DatabaseService } from '../../../shared/database/database.service';
import {
  classEnrollments,
  classes,
  classTeachers,
  courses,
} from '../../../shared/database/schema';
import { andInstitutionScope } from '../../../shared/tenancy/tenant-scope';
import type { ClassWithCourse } from '../domain/class.entity';
import type { ClassesRepositoryPort } from '../domain/classes.repository.port';

const CLASS_WITH_COURSE_SELECT = {
  id: classes.id,
  institutionId: classes.institutionId,
  courseId: classes.courseId,
  courseTitle: courses.title,
  courseCode: courses.code,
  name: classes.name,
  term: classes.term,
  description: classes.description,
  createdAt: classes.createdAt,
  updatedAt: classes.updatedAt,
};

@Injectable()
export class DrizzleClassesRepository implements ClassesRepositoryPort {
  constructor(private readonly databaseService: DatabaseService) {}

  async listByInstitution(
    institutionId: string,
    courseId?: string,
  ): Promise<ClassWithCourse[]> {
    return this.databaseService.db
      .select(CLASS_WITH_COURSE_SELECT)
      .from(classes)
      .innerJoin(
        courses,
        and(
          eq(classes.courseId, courses.id),
          eq(courses.institutionId, classes.institutionId),
        ),
      )
      .where(
        andInstitutionScope(
          classes.institutionId,
          institutionId,
          courseId ? eq(classes.courseId, courseId) : undefined,
        ),
      )
      .orderBy(asc(classes.name), asc(classes.createdAt));
  }

  async listAssignedToTeacher(
    institutionId: string,
    userId: string,
    courseId?: string,
  ): Promise<ClassWithCourse[]> {
    return this.databaseService.db
      .select(CLASS_WITH_COURSE_SELECT)
      .from(classes)
      .innerJoin(
        courses,
        and(
          eq(classes.courseId, courses.id),
          eq(courses.institutionId, classes.institutionId),
        ),
      )
      .innerJoin(
        classTeachers,
        and(
          eq(classTeachers.classId, classes.id),
          eq(classTeachers.institutionId, classes.institutionId),
          eq(classTeachers.userId, userId),
        ),
      )
      .where(
        andInstitutionScope(
          classes.institutionId,
          institutionId,
          courseId ? eq(classes.courseId, courseId) : undefined,
        ),
      )
      .orderBy(asc(classes.name), asc(classes.createdAt));
  }

  async listEnrolledForStudent(
    institutionId: string,
    userId: string,
    courseId?: string,
  ): Promise<ClassWithCourse[]> {
    return this.databaseService.db
      .select(CLASS_WITH_COURSE_SELECT)
      .from(classes)
      .innerJoin(
        courses,
        and(
          eq(classes.courseId, courses.id),
          eq(courses.institutionId, classes.institutionId),
        ),
      )
      .innerJoin(
        classEnrollments,
        and(
          eq(classEnrollments.classId, classes.id),
          eq(classEnrollments.institutionId, classes.institutionId),
          eq(classEnrollments.userId, userId),
        ),
      )
      .where(
        andInstitutionScope(
          classes.institutionId,
          institutionId,
          courseId ? eq(classes.courseId, courseId) : undefined,
        ),
      )
      .orderBy(asc(classes.name), asc(classes.createdAt));
  }

  async findByIdInInstitution(
    institutionId: string,
    classId: string,
  ): Promise<ClassWithCourse | null> {
    const [row] = await this.databaseService.db
      .select(CLASS_WITH_COURSE_SELECT)
      .from(classes)
      .innerJoin(
        courses,
        and(
          eq(classes.courseId, courses.id),
          eq(courses.institutionId, classes.institutionId),
        ),
      )
      .where(
        andInstitutionScope(
          classes.institutionId,
          institutionId,
          eq(classes.id, classId),
        ),
      )
      .limit(1);

    return row ?? null;
  }

  async create(input: {
    institutionId: string;
    courseId: string;
    name: string;
    term: string | null;
    description: string | null;
  }): Promise<ClassWithCourse> {
    const [inserted] = await this.databaseService.db
      .insert(classes)
      .values({
        institutionId: input.institutionId,
        courseId: input.courseId,
        name: input.name,
        term: input.term,
        description: input.description,
      })
      .returning({ id: classes.id });

    if (!inserted) {
      throw new Error('Failed to create class');
    }

    const full = await this.findByIdInInstitution(
      input.institutionId,
      inserted.id,
    );
    if (!full) {
      throw new Error('Created class could not be loaded');
    }

    return full;
  }

  async updateInInstitution(
    institutionId: string,
    classId: string,
    input: {
      courseId?: string;
      name?: string;
      term?: string | null;
      description?: string | null;
    },
  ): Promise<ClassWithCourse | null> {
    const [updated] = await this.databaseService.db
      .update(classes)
      .set({
        ...(input.courseId !== undefined ? { courseId: input.courseId } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.term !== undefined ? { term: input.term } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        updatedAt: new Date(),
      })
      .where(
        andInstitutionScope(
          classes.institutionId,
          institutionId,
          eq(classes.id, classId),
        ),
      )
      .returning({ id: classes.id });

    if (!updated) {
      return null;
    }

    return this.findByIdInInstitution(institutionId, updated.id);
  }

  async deleteInInstitution(
    institutionId: string,
    classId: string,
  ): Promise<boolean> {
    const deleted = await this.databaseService.db
      .delete(classes)
      .where(
        andInstitutionScope(
          classes.institutionId,
          institutionId,
          eq(classes.id, classId),
        ),
      )
      .returning({ id: classes.id });

    return deleted.length > 0;
  }

  async isTeacherAssigned(
    institutionId: string,
    classId: string,
    userId: string,
  ): Promise<boolean> {
    const [row] = await this.databaseService.db
      .select({ id: classTeachers.id })
      .from(classTeachers)
      .where(
        andInstitutionScope(
          classTeachers.institutionId,
          institutionId,
          eq(classTeachers.classId, classId),
          eq(classTeachers.userId, userId),
        ),
      )
      .limit(1);

    return Boolean(row);
  }

  async isStudentEnrolled(
    institutionId: string,
    classId: string,
    userId: string,
  ): Promise<boolean> {
    const [row] = await this.databaseService.db
      .select({ id: classEnrollments.id })
      .from(classEnrollments)
      .where(
        andInstitutionScope(
          classEnrollments.institutionId,
          institutionId,
          eq(classEnrollments.classId, classId),
          eq(classEnrollments.userId, userId),
        ),
      )
      .limit(1);

    return Boolean(row);
  }
}
