import { relations } from 'drizzle-orm';

import { assessments } from './assessments';
import { attendanceRecords } from './attendance-records';
import { attendanceSessions } from './attendance-sessions';
import { classEnrollments } from './class-enrollments';
import { classTeachers } from './class-teachers';
import { classes } from './classes';
import { courses } from './courses';
import { grades } from './grades';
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
  assessments: many(assessments),
  grades: many(grades),
  attendanceSessions: many(attendanceSessions),
  attendanceRecords: many(attendanceRecords),
}));

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(institutionMemberships),
  teachingAssignments: many(classTeachers),
  enrollments: many(classEnrollments),
  grades: many(grades, { relationName: 'student_grades' }),
  gradedRecords: many(grades, { relationName: 'graded_by_user' }),
  attendanceRecords: many(attendanceRecords, {
    relationName: 'student_attendance',
  }),
  recordedAttendance: many(attendanceRecords, {
    relationName: 'recorded_by_user',
  }),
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
  assessments: many(assessments),
  attendanceSessions: many(attendanceSessions),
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
  attendanceSessions: many(attendanceSessions),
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

export const assessmentsRelations = relations(assessments, ({ one, many }) => ({
  institution: one(institutions, {
    fields: [assessments.institutionId],
    references: [institutions.id],
  }),
  classItem: one(classes, {
    fields: [assessments.classId],
    references: [classes.id],
  }),
  grades: many(grades),
}));

export const gradesRelations = relations(grades, ({ one }) => ({
  institution: one(institutions, {
    fields: [grades.institutionId],
    references: [institutions.id],
  }),
  assessment: one(assessments, {
    fields: [grades.assessmentId],
    references: [assessments.id],
  }),
  student: one(users, {
    fields: [grades.studentUserId],
    references: [users.id],
    relationName: 'student_grades',
  }),
  gradedBy: one(users, {
    fields: [grades.gradedByUserId],
    references: [users.id],
    relationName: 'graded_by_user',
  }),
}));

export const attendanceSessionsRelations = relations(
  attendanceSessions,
  ({ one, many }) => ({
    institution: one(institutions, {
      fields: [attendanceSessions.institutionId],
      references: [institutions.id],
    }),
    classItem: one(classes, {
      fields: [attendanceSessions.classId],
      references: [classes.id],
    }),
    lesson: one(lessons, {
      fields: [attendanceSessions.lessonId],
      references: [lessons.id],
    }),
    records: many(attendanceRecords),
  }),
);

export const attendanceRecordsRelations = relations(
  attendanceRecords,
  ({ one }) => ({
    institution: one(institutions, {
      fields: [attendanceRecords.institutionId],
      references: [institutions.id],
    }),
    session: one(attendanceSessions, {
      fields: [attendanceRecords.sessionId],
      references: [attendanceSessions.id],
    }),
    student: one(users, {
      fields: [attendanceRecords.studentUserId],
      references: [users.id],
      relationName: 'student_attendance',
    }),
    recordedBy: one(users, {
      fields: [attendanceRecords.recordedByUserId],
      references: [users.id],
      relationName: 'recorded_by_user',
    }),
  }),
);
