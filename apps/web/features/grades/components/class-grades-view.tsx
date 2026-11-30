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
import { ArrowLeft, Award, Plus, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import {
  ASSESSMENT_TYPES,
  type AssessmentSummary,
  type AssessmentType,
  type ClassEnrollmentItem,
  type ClassSummary,
  type GradeRecordSummary,
  type StudentClassGradesSummary,
  type UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import {
  fetchClass,
  fetchClassEnrollments,
} from '../../classes/api/classes-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import {
  createAssessment,
  deleteAssessment,
  fetchAssessmentGrades,
  fetchClassAssessments,
  fetchMyClassGrades,
  saveAssessmentGrades,
  updateAssessment,
} from '../api/grades-api';

const ASSESSMENT_TYPE_LABELS: Record<AssessmentType, string> = {
  EXAM: 'Exam',
  ASSIGNMENT: 'Assignment',
  QUIZ: 'Quiz',
  PROJECT: 'Project',
  PARTICIPATION: 'Participation',
};

interface GradeDraftRow {
  score: string;
  feedback: string;
}

export function ClassGradesView({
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
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [enrollments, setEnrollments] = useState<ClassEnrollmentItem[]>([]);
  const [studentGrades, setStudentGrades] =
    useState<StudentClassGradesSummary | null>(null);

  const [selectedAssessmentId, setSelectedAssessmentId] = useState<
    string | null
  >(null);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, GradeDraftRow>>(
    {},
  );
  const [loadingGrades, setLoadingGrades] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Create assessment form state
  const [title, setTitle] = useState('');
  const [type, setType] = useState<AssessmentType>('EXAM');
  const [maxScore, setMaxScore] = useState('100');
  const [weight, setWeight] = useState('1');
  const [dueDate, setDueDate] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [creating, setCreating] = useState(false);

  const [savingGrades, setSavingGrades] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AssessmentSummary | null>(
    null,
  );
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
          const myGrades = await fetchMyClassGrades(
            request,
            matched.institutionId,
            classId,
          );
          if (!cancelled) {
            setStudentGrades(myGrades);
            setAssessments([]);
            setEnrollments([]);
            setError(null);
          }
          return;
        }

        const [assessmentRows, enrollmentRows] = await Promise.all([
          fetchClassAssessments(request, matched.institutionId, classId),
          fetchClassEnrollments(request, matched.institutionId, classId),
        ]);

        if (!cancelled) {
          setAssessments(assessmentRows);
          setEnrollments(enrollmentRows);
          setSelectedAssessmentId((prev) =>
            prev && assessmentRows.some((a) => a.id === prev)
              ? prev
              : (assessmentRows[0]?.id ?? null),
          );
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load class grades',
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
    if (!membership || membership.role === 'STUDENT' || !selectedAssessmentId) {
      return;
    }

    const institutionId = membership.institutionId;
    const assessmentId = selectedAssessmentId;
    let cancelled = false;

    async function loadAssessmentGrades() {
      setLoadingGrades(true);
      try {
        const rows = await fetchAssessmentGrades(
          request,
          institutionId,
          assessmentId,
        );
        if (cancelled) {
          return;
        }
        const byStudent = new Map<string, GradeRecordSummary>(
          rows.map((r) => [r.studentUserId, r]),
        );
        const nextDrafts: Record<string, GradeDraftRow> = {};
        for (const student of enrollments) {
          const existing = byStudent.get(student.userId);
          nextDrafts[student.userId] = {
            score: existing ? String(existing.score) : '',
            feedback: existing?.feedback ?? '',
          };
        }
        setGradeDrafts(nextDrafts);
      } catch (err) {
        if (!cancelled) {
          setActionError(
            err instanceof Error
              ? err.message
              : 'Failed to load assessment grades',
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingGrades(false);
        }
      }
    }

    void loadAssessmentGrades();
    return () => {
      cancelled = true;
    };
  }, [enrollments, membership, request, selectedAssessmentId]);

  function triggerReload() {
    setLoading(true);
    setError(null);
    setActionError(null);
    setActionMessage(null);
    setReloadKey((prev) => prev + 1);
  }

  async function handleCreateAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership) {
      return;
    }

    const trimmedTitle = title.trim();
    const parsedMaxScore = Number(maxScore);
    const parsedWeight = Number(weight);

    if (!trimmedTitle) {
      setActionError('Assessment title is required.');
      return;
    }
    if (!Number.isFinite(parsedMaxScore) || parsedMaxScore <= 0) {
      setActionError('Max score must be a positive number.');
      return;
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      setActionError('Weight must be a positive number.');
      return;
    }

    setCreating(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const created = await createAssessment(
        request,
        membership.institutionId,
        classId,
        {
          title: trimmedTitle,
          type,
          maxScore: parsedMaxScore,
          weight: parsedWeight,
          dueDate: dueDate || undefined,
          isPublished,
        },
      );
      setAssessments((prev) => [created, ...prev]);
      setSelectedAssessmentId(created.id);
      setTitle('');
      setDueDate('');
      setActionMessage(`Assessment "${created.title}" created.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to create assessment',
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleTogglePublish(assessment: AssessmentSummary) {
    if (!membership) {
      return;
    }
    setActionError(null);
    setActionMessage(null);
    try {
      const updated = await updateAssessment(
        request,
        membership.institutionId,
        assessment.id,
        { isPublished: !assessment.isPublished },
      );
      setAssessments((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setActionMessage(
        updated.isPublished
          ? `"${updated.title}" is now visible to students.`
          : `"${updated.title}" moved to draft.`,
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update assessment',
      );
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
      await deleteAssessment(
        request,
        membership.institutionId,
        pendingDelete.id,
      );
      const remaining = assessments.filter(
        (item) => item.id !== pendingDelete.id,
      );
      setAssessments(remaining);
      if (selectedAssessmentId === pendingDelete.id) {
        setSelectedAssessmentId(remaining[0]?.id ?? null);
      }
      setActionMessage(`Assessment "${pendingDelete.title}" removed.`);
      setPendingDelete(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to remove assessment',
      );
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleSaveGrades(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership || !selectedAssessment) {
      return;
    }

    const payload: Array<{
      studentUserId: string;
      score: number;
      feedback: string | null;
    }> = [];

    for (const student of enrollments) {
      const draft = gradeDrafts[student.userId];
      if (!draft || draft.score.trim() === '') {
        continue;
      }
      const numericScore = Number(draft.score);
      if (
        !Number.isFinite(numericScore) ||
        numericScore < 0 ||
        numericScore > selectedAssessment.maxScore
      ) {
        setActionError(
          `Score for ${student.fullName} must be between 0 and ${selectedAssessment.maxScore}.`,
        );
        return;
      }
      payload.push({
        studentUserId: student.userId,
        score: numericScore,
        feedback: draft.feedback.trim() || null,
      });
    }

    if (payload.length === 0) {
      setActionError('Enter at least one student score before saving.');
      return;
    }

    setSavingGrades(true);
    setActionError(null);
    setActionMessage(null);
    try {
      await saveAssessmentGrades(
        request,
        membership.institutionId,
        selectedAssessment.id,
        { grades: payload },
      );
      setActionMessage(
        `Saved ${payload.length} grade record${payload.length === 1 ? '' : 's'} for "${selectedAssessment.title}".`,
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save grades',
      );
    } finally {
      setSavingGrades(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading class grades..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load grades"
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

  const selectedAssessment =
    assessments.find((item) => item.id === selectedAssessmentId) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${classItem.name} · Grades`}
        description={
          membership.role === 'STUDENT'
            ? 'Your published assessment results and weighted average for this class.'
            : 'Define assessments and record numeric grades for enrolled students.'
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
              <Link href={`/${institutionSlug}/classes/${classId}/attendance`}>
                Attendance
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
        studentGrades && studentGrades.entries.length > 0 ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Weighted average</CardDescription>
                  <CardTitle className="text-2xl">
                    {studentGrades.weightedAveragePercentage !== null
                      ? `${studentGrades.weightedAveragePercentage}%`
                      : 'Pending'}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Graded assessments</CardDescription>
                  <CardTitle className="text-2xl">
                    {studentGrades.gradedCount} /{' '}
                    {studentGrades.totalAssessments}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Published assessments</CardDescription>
                  <CardTitle className="text-2xl">
                    {studentGrades.totalAssessments}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Assessment Results</CardTitle>
                <CardDescription>
                  Scores are shown alongside their maximum points, percentage,
                  and weight.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                      <tr>
                        <th scope="col" className="py-2 pr-4">
                          Assessment
                        </th>
                        <th scope="col" className="py-2 pr-4">
                          Type
                        </th>
                        <th scope="col" className="py-2 pr-4">
                          Due Date
                        </th>
                        <th scope="col" className="py-2 pr-4">
                          Weight
                        </th>
                        <th scope="col" className="py-2 pr-4">
                          Score
                        </th>
                        <th scope="col" className="py-2">
                          Feedback
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {studentGrades.entries.map((entry) => (
                        <tr key={entry.assessmentId}>
                          <td className="py-3 pr-4 font-medium text-foreground">
                            {entry.assessmentTitle}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant="outline">
                              {ASSESSMENT_TYPE_LABELS[entry.assessmentType]}
                            </Badge>
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground">
                            {entry.dueDate ?? '—'}
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground">
                            {entry.weight}x
                          </td>
                          <td className="py-3 pr-4 font-medium">
                            {entry.score !== null ? (
                              <span>
                                {entry.score} / {entry.maxScore} (
                                {entry.percentage}%)
                              </span>
                            ) : (
                              <span className="text-muted-foreground">
                                Not graded yet
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-muted-foreground">
                            {entry.feedback ?? '—'}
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
            icon={<Award className="h-5 w-5" aria-hidden="true" />}
            title="No published assessments yet"
            description="Once your teacher publishes assessments and records scores, your results will appear here."
          />
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Create Assessment</CardTitle>
                <CardDescription>
                  Add an exam, assignment, quiz, project, or participation
                  record.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => void handleCreateAssessment(e)}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="assessment-title">Title</Label>
                    <Input
                      id="assessment-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Midterm Exam"
                      required
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="assessment-type">Type</Label>
                      <select
                        id="assessment-type"
                        value={type}
                        onChange={(e) =>
                          setType(e.target.value as AssessmentType)
                        }
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {ASSESSMENT_TYPES.map((item) => (
                          <option key={item} value={item}>
                            {ASSESSMENT_TYPE_LABELS[item]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="assessment-due-date">
                        Due date (optional)
                      </Label>
                      <Input
                        id="assessment-due-date"
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="assessment-max-score">Max score</Label>
                      <Input
                        id="assessment-max-score"
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={maxScore}
                        onChange={(e) => setMaxScore(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="assessment-weight">Weight</Label>
                      <Input
                        id="assessment-weight"
                        type="number"
                        step="0.1"
                        min="0.01"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                    />
                    Publish to enrolled students
                  </label>
                  <Button type="submit" disabled={creating} className="w-full">
                    <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    {creating ? 'Creating...' : 'Create assessment'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Class Assessments</CardTitle>
                <CardDescription>
                  Select an assessment to enter or update student scores.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {assessments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No assessments created yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-md border border-border">
                    {assessments.map((assessment) => {
                      const isSelected = assessment.id === selectedAssessmentId;
                      return (
                        <li
                          key={assessment.id}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 ${
                            isSelected ? 'bg-muted/60' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedAssessmentId(assessment.id)
                            }
                            className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <p className="truncate text-sm font-medium text-foreground">
                              {assessment.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {ASSESSMENT_TYPE_LABELS[assessment.type]} · Max{' '}
                              {assessment.maxScore} · Weight {assessment.weight}
                              x ·{' '}
                              {assessment.isPublished ? 'Published' : 'Draft'}
                            </p>
                          </button>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void handleTogglePublish(assessment)
                              }
                            >
                              {assessment.isPublished ? 'Unpublish' : 'Publish'}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`Delete assessment ${assessment.title}`}
                              onClick={() => setPendingDelete(assessment)}
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                          </div>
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
              <CardHeader>
                <CardTitle>
                  {selectedAssessment
                    ? `Grade Entry · ${selectedAssessment.title}`
                    : 'Grade Entry'}
                </CardTitle>
                <CardDescription>
                  {selectedAssessment
                    ? `Enter scores from 0 to ${selectedAssessment.maxScore} for enrolled students.`
                    : 'Select or create an assessment to record student grades.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!selectedAssessment ? (
                  <p className="text-sm text-muted-foreground">
                    No assessment selected.
                  </p>
                ) : enrollments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Enroll students in this class before recording grades.
                  </p>
                ) : loadingGrades ? (
                  <LoadingState label="Loading grades..." />
                ) : (
                  <form
                    onSubmit={(e) => void handleSaveGrades(e)}
                    className="space-y-4"
                  >
                    <div className="space-y-3">
                      {enrollments.map((student) => {
                        const draft = gradeDrafts[student.userId] ?? {
                          score: '',
                          feedback: '',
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
                              <Label htmlFor={`grade-score-${student.userId}`}>
                                Score (0–{selectedAssessment.maxScore})
                              </Label>
                              <Input
                                id={`grade-score-${student.userId}`}
                                type="number"
                                step="0.01"
                                min="0"
                                max={selectedAssessment.maxScore}
                                value={draft.score}
                                onChange={(e) =>
                                  setGradeDrafts((prev) => ({
                                    ...prev,
                                    [student.userId]: {
                                      ...draft,
                                      score: e.target.value,
                                    },
                                  }))
                                }
                              />
                            </div>
                            <div className="space-y-1 sm:col-span-5">
                              <Label
                                htmlFor={`grade-feedback-${student.userId}`}
                              >
                                Feedback (optional)
                              </Label>
                              <Input
                                id={`grade-feedback-${student.userId}`}
                                value={draft.feedback}
                                onChange={(e) =>
                                  setGradeDrafts((prev) => ({
                                    ...prev,
                                    [student.userId]: {
                                      ...draft,
                                      feedback: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Optional feedback"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" disabled={savingGrades}>
                        <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        {savingGrades ? 'Saving grades...' : 'Save grades'}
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
            <DialogTitle>Delete assessment</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `Delete "${pendingDelete.title}" and all recorded student grades for this assessment?`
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
