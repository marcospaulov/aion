import type { ClassRosterMember, ClassWithCourse } from './class.entity';

export const CLASSES_REPOSITORY = Symbol('CLASSES_REPOSITORY');

export interface ClassesRepositoryPort {
  listByInstitution(
    institutionId: string,
    courseId?: string,
  ): Promise<ClassWithCourse[]>;
  listAssignedToTeacher(
    institutionId: string,
    userId: string,
    courseId?: string,
  ): Promise<ClassWithCourse[]>;
  listEnrolledForStudent(
    institutionId: string,
    userId: string,
    courseId?: string,
  ): Promise<ClassWithCourse[]>;
  findByIdInInstitution(
    institutionId: string,
    classId: string,
  ): Promise<ClassWithCourse | null>;
  create(input: {
    institutionId: string;
    courseId: string;
    name: string;
    term: string | null;
    description: string | null;
  }): Promise<ClassWithCourse>;
  updateInInstitution(
    institutionId: string,
    classId: string,
    input: {
      courseId?: string;
      name?: string;
      term?: string | null;
      description?: string | null;
    },
  ): Promise<ClassWithCourse | null>;
  deleteInInstitution(institutionId: string, classId: string): Promise<boolean>;
  isTeacherAssigned(
    institutionId: string,
    classId: string,
    userId: string,
  ): Promise<boolean>;
  isStudentEnrolled(
    institutionId: string,
    classId: string,
    userId: string,
  ): Promise<boolean>;
  listTeachers(
    institutionId: string,
    classId: string,
  ): Promise<ClassRosterMember[]>;
  assignTeacher(input: {
    institutionId: string;
    classId: string;
    userId: string;
  }): Promise<ClassRosterMember>;
  removeTeacher(
    institutionId: string,
    classId: string,
    userId: string,
  ): Promise<boolean>;
  listEnrollments(
    institutionId: string,
    classId: string,
  ): Promise<ClassRosterMember[]>;
  enrollStudent(input: {
    institutionId: string;
    classId: string;
    userId: string;
  }): Promise<ClassRosterMember>;
  removeEnrollment(
    institutionId: string,
    classId: string,
    userId: string,
  ): Promise<boolean>;
}
