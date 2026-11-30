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
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { ArrowLeft, CalendarCheck, Plus, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import {
  ATTENDANCE_STATUSES,
  type AttendanceRecordSummary,
  type AttendanceSessionSummary,
  type AttendanceStatus,
  type ClassEnrollmentItem,
  type ClassSummary,
  type LessonSummary,
  type StudentClassAttendanceSummary,
  type UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import {
  fetchClass,
  fetchClassEnrollments,
} from '../../classes/api/classes-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import { fetchClassLessons } from '../../lessons/api/lessons-api';
import {
  createAttendanceSession,
  deleteAttendanceSession,
  fetchClassAttendanceSessions,
  fetchMyClassAttendance,
  fetchSessionAttendanceRecords,
  saveSessionAttendanceRecords,
} from '../api/attendance-api';

const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: 'Present',
  ABSENT: 'Absent',
  LATE: 'Late',
  EXCUSED: 'Excused',
};

interface AttendanceDraftRow {
  status: AttendanceStatus;
  notes: string;
}

export function ClassAttendanceView({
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
  const [sessions, setSessions] = useState<AttendanceSessionSummary[]>([]);
  const [enrollments, setEnrollments] = useState<ClassEnrollmentItem[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [studentAttendance, setStudentAttendance] =
    useState<StudentClassAttendanceSummary | null>(null);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [recordDrafts, setRecordDrafts] = useState<
    Record<string, AttendanceDraftRow>
  >({});
  const [loadingRecords, setLoadingRecords] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Create session form state
  const [title, setTitle] = useState('');
  const [sessionDate, setSessionDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [lessonId, setLessonId] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);

  const [savingRecords, setSavingRecords] = useState(false);
  const [pendingDelete, setPendingDelete] =
    useState<AttendanceSessionSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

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
          const myAttendance = await fetchMyClassAttendance(
            request,
            matched.institutionId,
            classId,
          );
          if (!cancelled) {
            setStudentAttendance(myAttendance);
            setSessions([]);
            setEnrollments([]);
            setLessons([]);
            setError(null);
          }
          return;
        }

        const [sessionRows, enrollmentRows, lessonRows] = await Promise.all([
          fetchClassAttendanceSessions(request, matched.institutionId, classId),
          fetchClassEnrollments(request, matched.institutionId, classId),
          fetchClassLessons(request, matched.institutionId, classId),
        ]);

        if (!cancelled) {
          setSessions(sessionRows);
          setEnrollments(enrollmentRows);
          setLessons(lessonRows);
          setSelectedSessionId((prev) =>
            prev && sessionRows.some((s) => s.id === prev)
              ? prev
              : (sessionRows[0]?.id ?? null),
          );
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load class attendance',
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

  useEffect(() => {
    if (!membership || membership.role === 'STUDENT' || !selectedSessionId) {
      return;
    }

    const institutionId = membership.institutionId;
    const sessionId = selectedSessionId;
    let cancelled = false;

    async function loadSessionRecords() {
      setLoadingRecords(true);
      try {
        const rows = await fetchSessionAttendanceRecords(
          request,
          institutionId,
          sessionId,
        );
        if (cancelled) {
          return;
        }
        const byStudent = new Map<string, AttendanceRecordSummary>(
          rows.map((r) => [r.studentUserId, r]),
        );
        const nextDrafts: Record<string, AttendanceDraftRow> = {};
        for (const student of enrollments) {
          const existing = byStudent.get(student.userId);
          nextDrafts[student.userId] = {
            status: existing?.status ?? 'PRESENT',
            notes: existing?.notes ?? '',
          };
        }
        setRecordDrafts(nextDrafts);
      } catch (err) {
        if (!cancelled) {
          setActionError(
            err instanceof Error
              ? err.message
              : 'Failed to load session attendance records',
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingRecords(false);
        }
      }
    }

    void loadSessionRecords();
    return () => {
      cancelled = true;
    };
  }, [enrollments, membership, request, selectedSessionId]);

  function triggerReload() {
    setLoading(true);
    setError(null);
    setActionError(null);
    setActionMessage(null);
    setReloadKey((prev) => prev + 1);
  }

  async function handleCreateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership) {
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setActionError('Session title is required.');
      return;
    }
    if (!sessionDate) {
      setActionError('Session date is required.');
      return;
    }

    setCreating(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const created = await createAttendanceSession(
        request,
        membership.institutionId,
        classId,
        {
          title: trimmedTitle,
          sessionDate,
          lessonId: lessonId || undefined,
          notes: notes.trim() || undefined,
        },
      );
      setSessions((prev) => [created, ...prev]);
      setSelectedSessionId(created.id);
      setTitle('');
      setNotes('');
      setLessonId('');
      setActionMessage(`Attendance session "${created.title}" created.`);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to create attendance session',
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmDelete() {
    if (!membership || !pendingDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    setActionMessage(null);
    try {
      await deleteAttendanceSession(
        request,
        membership.institutionId,
        pendingDelete.id,
      );
      const remaining = sessions.filter((item) => item.id !== pendingDelete.id);
      setSessions(remaining);
      if (selectedSessionId === pendingDelete.id) {
        setSelectedSessionId(remaining[0]?.id ?? null);
      }
      setActionMessage(`Session "${pendingDelete.title}" removed.`);
      setPendingDelete(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to remove attendance session',
      );
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  function handleMarkAllPresent() {
    setRecordDrafts((prev) => {
      const next: Record<string, AttendanceDraftRow> = {};
      for (const student of enrollments) {
        next[student.userId] = {
          status: 'PRESENT',
          notes: prev[student.userId]?.notes ?? '',
        };
      }
      return next;
    });
  }

  async function handleSaveRecords(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership || !selectedSession || enrollments.length === 0) {
      return;
    }

    const records = enrollments.map((student) => {
      const draft = recordDrafts[student.userId] ?? {
        status: 'PRESENT' as AttendanceStatus,
        notes: '',
      };
      return {
        studentUserId: student.userId,
        status: draft.status,
        notes: draft.notes.trim() || null,
      };
    });

    setSavingRecords(true);
    setActionError(null);
    setActionMessage(null);
    try {
      await saveSessionAttendanceRecords(
        request,
        membership.institutionId,
        selectedSession.id,
        { records },
      );
      setActionMessage(
        `Saved attendance for ${records.length} student${records.length === 1 ? '' : 's'} in "${selectedSession.title}".`,
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to save attendance records',
      );
    } finally {
      setSavingRecords(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading class attendance..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load attendance"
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

  const selectedSession =
    sessions.find((item) => item.id === selectedSessionId) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${classItem.name} · Attendance`}
        description={
          membership.role === 'STUDENT'
            ? 'Your attendance summary and session history for this class.'
            : 'Schedule class attendance sessions and record student statuses.'
        }
        badge={<Badge variant="outline">{classItem.courseTitle}</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes/${classId}`}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Back to class
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes/${classId}/grades`}>
                Grades
              </Link>
            </Button>
          </div>
        }
      />

      {actionError ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </p>
      ) : null}

      {actionMessage ? (
        <p
          role="status"
          className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {actionMessage}
        </p>
      ) : null}

      {membership.role === 'STUDENT' ? (
        studentAttendance && studentAttendance.entries.length > 0 ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-5">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Attendance rate</CardDescription>
                  <CardTitle className="text-2xl">
                    {studentAttendance.attendanceRatePercentage !== null
                      ? `${studentAttendance.attendanceRatePercentage}%`
                      : 'Pending'}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Present</CardDescription>
                  <CardTitle className="text-2xl">
                    {studentAttendance.presentCount}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Late</CardDescription>
                  <CardTitle className="text-2xl">
                    {studentAttendance.lateCount}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Excused</CardDescription>
                  <CardTitle className="text-2xl">
                    {studentAttendance.excusedCount}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Absent</CardDescription>
                  <CardTitle className="text-2xl">
                    {studentAttendance.absentCount}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Session History</CardTitle>
                <CardDescription>
                  Status labels and notes for each recorded class session.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                      <tr>
                        <th scope="col" className="py-2 pr-4">
                          Date
                        </th>
                        <th scope="col" className="py-2 pr-4">
                          Session
                        </th>
                        <th scope="col" className="py-2 pr-4">
                          Status
                        </th>
                        <th scope="col" className="py-2">
                          Notes
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {studentAttendance.entries.map((entry) => (
                        <tr key={entry.sessionId}>
                          <td className="py-3 pr-4 text-muted-foreground">
                            {entry.sessionDate}
                          </td>
                          <td className="py-3 pr-4 font-medium text-foreground">
                            {entry.sessionTitle}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant="outline">
                              {entry.status
                                ? ATTENDANCE_STATUS_LABELS[entry.status]
                                : 'Unrecorded'}
                            </Badge>
                          </td>
                          <td className="py-3 text-muted-foreground">
                            {entry.notes ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <EmptyState
            icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
            title="No attendance sessions yet"
            description="Your attendance history will appear here once sessions are recorded for this class."
          />
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Create Attendance Session</CardTitle>
                <CardDescription>
                  Create a dated session and optionally link it to a lesson.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => void handleCreateSession(e)}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="session-title">Session title</Label>
                    <Input
                      id="session-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Week 3 Lab"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="session-date">Date</Label>
                    <Input
                      id="session-date"
                      type="date"
                      value={sessionDate}
                      onChange={(e) => setSessionDate(e.target.value)}
                      required
                    />
                  </div>
                  {lessons.length > 0 ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="session-lesson">
                        Linked lesson (optional)
                      </Label>
                      <select
                        id="session-lesson"
                        value={lessonId}
                        onChange={(e) => setLessonId(e.target.value)}
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="">None (standalone session)</option>
                        {lessons.map((lesson) => (
                          <option key={lesson.id} value={lesson.id}>
                            {lesson.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                  <div className="space-y-1.5">
                    <Label htmlFor="session-notes">
                      Session notes (optional)
                    </Label>
                    <Input
                      id="session-notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Room or session context"
                    />
                  </div>
                  <Button type="submit" disabled={creating} className="w-full">
                    <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    {creating ? 'Creating...' : 'Create session'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Attendance Sessions</CardTitle>
                <CardDescription>
                  Select a session to mark or update student attendance.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {sessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No attendance sessions created yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-md border border-border">
                    {sessions.map((session) => {
                      const isSelected = session.id === selectedSessionId;
                      return (
                        <li
                          key={session.id}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 ${
                            isSelected ? 'bg-muted/60' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedSessionId(session.id)}
                            className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <p className="truncate text-sm font-medium text-foreground">
                              {session.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {session.sessionDate}
                              {session.notes ? ` · ${session.notes}` : ''}
                            </p>
                          </button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Delete session ${session.title}`}
                            onClick={() => setPendingDelete(session)}
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>
                    {selectedSession
                      ? `Roll Call · ${selectedSession.title}`
                      : 'Roll Call'}
                  </CardTitle>
                  <CardDescription>
                    {selectedSession
                      ? `Mark attendance for ${selectedSession.sessionDate}.`
                      : 'Select or create an attendance session to record student statuses.'}
                  </CardDescription>
                </div>
                {selectedSession && enrollments.length > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleMarkAllPresent}
                  >
                    Mark all present
                  </Button>
                ) : null}
              </CardHeader>
              <CardContent>
                {!selectedSession ? (
                  <p className="text-sm text-muted-foreground">
                    No session selected.
                  </p>
                ) : enrollments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Enroll students in this class before recording attendance.
                  </p>
                ) : loadingRecords ? (
                  <LoadingState label="Loading attendance records..." />
                ) : (
                  <form
                    onSubmit={(e) => void handleSaveRecords(e)}
                    className="space-y-4"
                  >
                    <div className="space-y-3">
                      {enrollments.map((student) => {
                        const draft = recordDrafts[student.userId] ?? {
                          status: 'PRESENT' as AttendanceStatus,
                          notes: '',
                        };
                        return (
                          <div
                            key={student.userId}
                            className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-12 sm:items-end"
                          >
                            <div className="sm:col-span-4">
                              <p className="text-sm font-medium text-foreground">
                                {student.fullName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {student.email}
                              </p>
                            </div>
                            <div className="space-y-1 sm:col-span-3">
                              <Label htmlFor={`att-status-${student.userId}`}>
                                Status
                              </Label>
                              <select
                                id={`att-status-${student.userId}`}
                                value={draft.status}
                                onChange={(e) =>
                                  setRecordDrafts((prev) => ({
                                    ...prev,
                                    [student.userId]: {
                                      ...draft,
                                      status: e.target
                                        .value as AttendanceStatus,
                                    },
                                  }))
                                }
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                {ATTENDANCE_STATUSES.map((status) => (
                                  <option key={status} value={status}>
                                    {ATTENDANCE_STATUS_LABELS[status]}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1 sm:col-span-5">
                              <Label htmlFor={`att-notes-${student.userId}`}>
                                Notes (optional)
                              </Label>
                              <Input
                                id={`att-notes-${student.userId}`}
                                value={draft.notes}
                                onChange={(e) =>
                                  setRecordDrafts((prev) => ({
                                    ...prev,
                                    [student.userId]: {
                                      ...draft,
                                      notes: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Optional note"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" disabled={savingRecords}>
                        <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        {savingRecords
                          ? 'Saving attendance...'
                          : 'Save attendance'}
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDelete(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete attendance session</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `Delete "${pendingDelete.title}" (${pendingDelete.sessionDate}) and all recorded attendance entries?`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
            >
              {deleting ? 'Deleting...' : 'Confirm delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
