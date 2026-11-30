'use client';

import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Label } from '@repo/ui/label';
import { ArrowLeft, Trash2, UserPlus, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import type {
  ClassEnrollmentItem,
  ClassSummary,
  ClassTeacherItem,
  InstitutionMemberItem,
  UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import { LessonsOrganizer } from '../../lessons/components/lessons-organizer';
import { fetchMemberships } from '../../memberships/api/memberships-api';
import {
  assignClassTeacher,
  enrollClassStudent,
  fetchClass,
  fetchClassEnrollments,
  fetchClassTeachers,
  removeClassEnrollment,
  removeClassTeacher,
} from '../api/classes-api';

interface PendingRosterRemoval {
  kind: 'teacher' | 'student';
  userId: string;
  fullName: string;
  email: string;
}

export function ClassDetailView({
  institutionSlug,
  classId,
}: {
  institutionSlug: string;
  classId: string;
}) {
  const { isLoaded, request } = useAuthenticatedApi();
  const [membership, setMembership] = useState<UserMembershipSummary | null>(
    null,
  );
  const [classItem, setClassItem] = useState<ClassSummary | null>(null);
  const [teachers, setTeachers] = useState<ClassTeacherItem[]>([]);
  const [enrollments, setEnrollments] = useState<ClassEnrollmentItem[]>([]);
  const [members, setMembers] = useState<InstitutionMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedTeacherUserId, setSelectedTeacherUserId] = useState('');
  const [assigningTeacher, setAssigningTeacher] = useState(false);

  const [selectedStudentUserId, setSelectedStudentUserId] = useState('');
  const [enrollingStudent, setEnrollingStudent] = useState(false);

  const [pendingRemoval, setPendingRemoval] =
    useState<PendingRosterRemoval | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    let cancelled = false;
    async function run() {
      try {
        const matched = await resolveInstitutionMembership(
          request,
          institutionSlug,
        );
        if (cancelled) {
          return;
        }

        setMembership(matched);
        if (!matched) {
          setClassItem(null);
          setError(null);
          return;
        }

        const currentClass = await fetchClass(
          request,
          matched.institutionId,
          classId,
        );
        if (cancelled) {
          return;
        }
        setClassItem(currentClass);

        if (matched.role === 'STUDENT') {
          setTeachers([]);
          setEnrollments([]);
          setMembers([]);
          setError(null);
          return;
        }

        const [teacherRows, enrollmentRows, memberRows] = await Promise.all([
          matched.role === 'MANAGER'
            ? fetchClassTeachers(request, matched.institutionId, classId)
            : Promise.resolve<ClassTeacherItem[]>([]),
          fetchClassEnrollments(request, matched.institutionId, classId),
          fetchMemberships(request, matched.institutionId),
        ]);

        if (!cancelled) {
          setTeachers(teacherRows);
          setEnrollments(enrollmentRows);
          setMembers(memberRows);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load class details',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [classId, institutionSlug, isLoaded, request, reloadKey]);

  function triggerReload() {
    setLoading(true);
    setError(null);
    setRosterError(null);
    setReloadKey((prev) => prev + 1);
  }

  const assignedTeacherIds = new Set(teachers.map((item) => item.userId));
  const enrolledStudentIds = new Set(enrollments.map((item) => item.userId));

  const availableTeachers = members.filter(
    (member) =>
      member.role === 'TEACHER' && !assignedTeacherIds.has(member.userId),
  );
  const availableStudents = members.filter(
    (member) =>
      member.role === 'STUDENT' && !enrolledStudentIds.has(member.userId),
  );

  async function handleAssignTeacher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership || !selectedTeacherUserId) {
      setRosterError('Please select a teacher to assign.');
      return;
    }

    setRosterError(null);
    setAssigningTeacher(true);
    try {
      const assigned = await assignClassTeacher(
        request,
        membership.institutionId,
        classId,
        { userId: selectedTeacherUserId },
      );
      setTeachers((prev) => [...prev, assigned]);
      setSelectedTeacherUserId('');
    } catch (err) {
      setRosterError(
        err instanceof Error ? err.message : 'Failed to assign teacher',
      );
    } finally {
      setAssigningTeacher(false);
    }
  }

  async function handleEnrollStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership || !selectedStudentUserId) {
      setRosterError('Please select a student to enroll.');
      return;
    }

    setRosterError(null);
    setEnrollingStudent(true);
    try {
      const enrolled = await enrollClassStudent(
        request,
        membership.institutionId,
        classId,
        { userId: selectedStudentUserId },
      );
      setEnrollments((prev) => [...prev, enrolled]);
      setSelectedStudentUserId('');
    } catch (err) {
      setRosterError(
        err instanceof Error ? err.message : 'Failed to enroll student',
      );
    } finally {
      setEnrollingStudent(false);
    }
  }

  async function handleConfirmRemoval() {
    if (!membership || !pendingRemoval) {
      return;
    }

    setRemoving(true);
    setRosterError(null);
    try {
      if (pendingRemoval.kind === 'teacher') {
        await removeClassTeacher(
          request,
          membership.institutionId,
          classId,
          pendingRemoval.userId,
        );
        setTeachers((prev) =>
          prev.filter((item) => item.userId !== pendingRemoval.userId),
        );
      } else {
        await removeClassEnrollment(
          request,
          membership.institutionId,
          classId,
          pendingRemoval.userId,
        );
        setEnrollments((prev) =>
          prev.filter((item) => item.userId !== pendingRemoval.userId),
        );
      }
      setPendingRemoval(null);
    } catch (err) {
      setRosterError(
        err instanceof Error ? err.message : 'Failed to update class roster',
      );
      setPendingRemoval(null);
    } finally {
      setRemoving(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading class workspace..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load class"
        message={error}
        onRetry={triggerReload}
      />
    );
  }

  if (!membership || !classItem) {
    return (
      <ErrorState
        title="Class not found"
        message="You do not have access to this class in the active institution."
      />
    );
  }

  const isManager = membership.role === 'MANAGER';
  const canManageLessons = membership.role !== 'STUDENT';

  return (
    <div className="space-y-6">
      <PageHeader
        title={classItem.name}
        description={
          classItem.description ||
          `${classItem.courseTitle}${classItem.term ? ` · ${classItem.term}` : ''}`
        }
        badge={
          <Badge variant="outline">
            {classItem.courseCode
              ? `${classItem.courseCode} · ${classItem.courseTitle}`
              : classItem.courseTitle}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes`}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                All classes
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes/${classId}/lessons`}>
                Lessons view
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes/${classId}/grades`}>
                Grades
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes/${classId}/attendance`}>
                Attendance
              </Link>
            </Button>
          </div>
        }
      />

      {rosterError ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {rosterError}
        </p>
      ) : null}

      {membership.role === 'STUDENT' ? (
        <EmptyState
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          title="Student enrollment active"
          description="Open the class lessons view to follow the published curriculum, or check your grades and attendance records."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href={`/${institutionSlug}/classes/${classId}/lessons`}>
                  Open lessons
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/${institutionSlug}/classes/${classId}/grades`}>
                  My grades
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link
                  href={`/${institutionSlug}/classes/${classId}/attendance`}
                >
                  My attendance
                </Link>
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {isManager ? (
              <Card>
                <CardHeader>
                  <CardTitle>Assigned Teachers</CardTitle>
                  <CardDescription>
                    Assign institution teachers to manage lessons and student
                    enrollments for this class.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form
                    onSubmit={(e) => void handleAssignTeacher(e)}
                    className="flex flex-col gap-2 sm:flex-row sm:items-end"
                  >
                    <div className="flex-1 space-y-1.5">
                      <Label htmlFor="assign-teacher-select">Teacher</Label>
                      <select
                        id="assign-teacher-select"
                        value={selectedTeacherUserId}
                        onChange={(e) =>
                          setSelectedTeacherUserId(e.target.value)
                        }
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="">Select a teacher...</option>
                        {availableTeachers.map((member) => (
                          <option key={member.userId} value={member.userId}>
                            {member.fullName} ({member.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={
                        assigningTeacher || availableTeachers.length === 0
                      }
                    >
                      <UserPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      {assigningTeacher ? 'Assigning...' : 'Assign teacher'}
                    </Button>
                  </form>

                  {teachers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No teachers assigned yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border rounded-md border border-border">
                      {teachers.map((teacher) => (
                        <li
                          key={teacher.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {teacher.fullName}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {teacher.email}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Remove teacher ${teacher.fullName}`}
                            onClick={() =>
                              setPendingRemoval({
                                kind: 'teacher',
                                userId: teacher.userId,
                                fullName: teacher.fullName,
                                email: teacher.email,
                              })
                            }
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ) : null}

            <Card className={isManager ? undefined : 'lg:col-span-2'}>
              <CardHeader>
                <CardTitle>Enrolled Students</CardTitle>
                <CardDescription>
                  Enroll institution students into this class so they can view
                  published lessons.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form
                  onSubmit={(e) => void handleEnrollStudent(e)}
                  className="flex flex-col gap-2 sm:flex-row sm:items-end"
                >
                  <div className="flex-1 space-y-1.5">
                    <Label htmlFor="enroll-student-select">Student</Label>
                    <select
                      id="enroll-student-select"
                      value={selectedStudentUserId}
                      onChange={(e) => setSelectedStudentUserId(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">Select a student...</option>
                      {availableStudents.map((member) => (
                        <option key={member.userId} value={member.userId}>
                          {member.fullName} ({member.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      enrollingStudent || availableStudents.length === 0
                    }
                  >
                    <UserPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    {enrollingStudent ? 'Enrolling...' : 'Enroll student'}
                  </Button>
                </form>

                {enrollments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No students enrolled yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-md border border-border">
                    {enrollments.map((student) => (
                      <li
                        key={student.id}
                        className="flex items-center justify-between gap-2 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {student.fullName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {student.email}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Remove student ${student.fullName}`}
                          onClick={() =>
                            setPendingRemoval({
                              kind: 'student',
                              userId: student.userId,
                              fullName: student.fullName,
                              email: student.email,
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <LessonsOrganizer
            institutionId={membership.institutionId}
            classId={classId}
            canEdit={canManageLessons}
          />
        </>
      )}

      <Dialog
        open={pendingRemoval !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingRemoval(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pendingRemoval?.kind === 'teacher'
                ? 'Remove teacher assignment'
                : 'Remove student enrollment'}
            </DialogTitle>
            <DialogDescription>
              {pendingRemoval
                ? `Remove ${pendingRemoval.fullName} (${pendingRemoval.email}) from "${classItem.name}"?`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingRemoval(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={removing}
              onClick={() => void handleConfirmRemoval()}
            >
              {removing ? 'Removing...' : 'Confirm removal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
