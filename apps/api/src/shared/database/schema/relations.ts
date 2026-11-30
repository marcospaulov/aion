import { relations } from 'drizzle-orm';

import { classEnrollments } from './class-enrollments';
import { classTeachers } from './class-teachers';
import { classes } from './classes';
import { courses } from './courses';
import { institutionMemberships } from './institution-memberships';
import { institutions } from './institutions';
import { lessons } from './lessons';
import { materials } from './materials';
import { users } from './users';

export const institutionsRelations = relations(institutions, ({ many }) => ({
  memberships: many(institutionMemberships),
  courses: many(courses),
  classes: many(classes),
  classTeachers: many(classTeachers),
  classEnrollments: many(classEnrollments),
  lessons: many(lessons),
  materials: many(materials),
}));

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(institutionMemberships),
  teachingAssignments: many(classTeachers),
  enrollments: many(classEnrollments),
}));

export const institutionMembershipsRelations = relations(
  institutionMemberships,
  ({ one }) => ({
    institution: one(institutions, {
      fields: [institutionMemberships.institutionId],
      references: [institutions.id],
    }),
    user: one(users, {
      fields: [institutionMemberships.userId],
      references: [users.id],
    }),
  }),
);

export const coursesRelations = relations(courses, ({ one, many }) => ({
  institution: one(institutions, {
    fields: [courses.institutionId],
    references: [institutions.id],
  }),
  classes: many(classes),
}));

export const classesRelations = relations(classes, ({ one, many }) => ({
  institution: one(institutions, {
    fields: [classes.institutionId],
    references: [institutions.id],
  }),
  course: one(courses, {
    fields: [classes.courseId],
    references: [courses.id],
  }),
  teachers: many(classTeachers),
  enrollments: many(classEnrollments),
  lessons: many(lessons),
}));

export const classTeachersRelations = relations(classTeachers, ({ one }) => ({
  institution: one(institutions, {
    fields: [classTeachers.institutionId],
    references: [institutions.id],
  }),
  classItem: one(classes, {
    fields: [classTeachers.classId],
    references: [classes.id],
  }),
  user: one(users, {
    fields: [classTeachers.userId],
    references: [users.id],
  }),
}));

export const classEnrollmentsRelations = relations(
  classEnrollments,
  ({ one }) => ({
    institution: one(institutions, {
      fields: [classEnrollments.institutionId],
      references: [institutions.id],
    }),
    classItem: one(classes, {
      fields: [classEnrollments.classId],
      references: [classes.id],
    }),
    user: one(users, {
      fields: [classEnrollments.userId],
      references: [users.id],
    }),
  }),
);

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  institution: one(institutions, {
    fields: [lessons.institutionId],
    references: [institutions.id],
  }),
  classItem: one(classes, {
    fields: [lessons.classId],
    references: [classes.id],
  }),
  materials: many(materials),
}));

export const materialsRelations = relations(materials, ({ one }) => ({
  institution: one(institutions, {
    fields: [materials.institutionId],
    references: [institutions.id],
  }),
  lesson: one(lessons, {
    fields: [materials.lessonId],
    references: [lessons.id],
  }),
}));
