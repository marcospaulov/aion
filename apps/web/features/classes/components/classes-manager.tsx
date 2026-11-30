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
  DialogTrigger,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { BookOpen, GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import type {
  ClassSummary,
  CourseSummary,
  UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { fetchCourses } from '../../courses/api/courses-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import {
  createClass,
  deleteClass,
  fetchClasses,
  updateClass,
} from '../api/classes-api';

export function ClassesManager({
  institutionSlug,
}: {
  institutionSlug: string;
}) {
  const { isLoaded, request } = useAuthenticatedApi();
  const [membership, setMembership] = useState<UserMembershipSummary | null>(
    null,
  );
  const [classes, setClasses] = useState<ClassSummary[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassSummary | null>(null);
  const [courseId, setCourseId] = useState('');
  const [name, setName] = useState('');
  const [term, setTerm] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<ClassSummary | null>(null);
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
          setClasses([]);
          setCourses([]);
          setError(null);
          return;
        }

        const [classRows, courseRows] = await Promise.all([
          fetchClasses(request, matched.institutionId),
          matched.role === 'MANAGER'
            ? fetchCourses(request, matched.institutionId)
            : Promise.resolve<CourseSummary[]>([]),
        ]);

        if (!cancelled) {
          setClasses(classRows);
          setCourses(courseRows);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load classes',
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
  }, [institutionSlug, isLoaded, request, reloadKey]);

  function triggerReload() {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  }

  function openCreateDialog() {
    setCourseId(courses[0]?.id ?? '');
    setName('');
    setTerm('');
    setDescription('');
    setFormError(null);
    setCreateOpen(true);
  }

  function openEditDialog(item: ClassSummary) {
    setCourseId(item.courseId);
    setName(item.name);
    setTerm(item.term ?? '');
    setDescription(item.description ?? '');
    setFormError(null);
    setEditingClass(item);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership) {
      return;
    }

    setFormError(null);
    setFeedback(null);
    if (!courseId.trim()) {
      setFormError('Please select a course.');
      return;
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Class name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createClass(request, membership.institutionId, {
        courseId,
        name: trimmedName,
        ...(term.trim() ? { term: term.trim() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
      });
      setClasses((prev) => [...prev, created]);
      setCreateOpen(false);
      setFeedback(`Created class "${created.name}".`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not create class',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership || !editingClass) {
      return;
    }

    setFormError(null);
    setFeedback(null);
    if (!courseId.trim()) {
      setFormError('Please select a course.');
      return;
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Class name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateClass(
        request,
        membership.institutionId,
        editingClass.id,
        {
          courseId,
          name: trimmedName,
          term: term.trim() || null,
          description: description.trim() || null,
        },
      );
      setClasses((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditingClass(null);
      setFeedback(`Updated class "${updated.name}".`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not update class',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!membership || !pendingDelete) {
      return;
    }

    setDeleting(true);
    setFeedback(null);
    try {
      await deleteClass(request, membership.institutionId, pendingDelete.id);
      setClasses((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      setFeedback(`Deleted class "${pendingDelete.name}".`);
      setPendingDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete class');
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const isManager = membership?.role === 'MANAGER';
  const roleDescription =
    membership?.role === 'MANAGER'
      ? `Manage all classes and rosters for ${membership.institutionName}.`
      : membership?.role === 'TEACHER'
        ? `Your assigned classes at ${membership.institutionName}.`
        : membership?.role === 'STUDENT'
          ? `Your enrolled classes at ${membership.institutionName}.`
          : `Classes for ${institutionSlug}.`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classes"
        description={roleDescription}
        badge={
          membership ? (
            <Badge variant={isManager ? 'default' : 'secondary'}>
              {membership.role}
            </Badge>
          ) : undefined
        }
        actions={
          isManager ? (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={openCreateDialog}
                  disabled={courses.length === 0}
                >
                  <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Create class
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create class</DialogTitle>
                  <DialogDescription>
                    Offer a concrete cohort section linked to an institution
                    course.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={(e) => void handleCreate(e)}
                  className="space-y-4"
                  noValidate
                >
                  <div className="space-y-2">
                    <Label htmlFor="create-class-course">Course</Label>
                    <select
                      id="create-class-course"
                      value={courseId}
                      onChange={(e) => setCourseId(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.code
                            ? `${course.code} — ${course.title}`
                            : course.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-class-name">Class name</Label>
                    <Input
                      id="create-class-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Section A — Morning"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-class-term">Term (optional)</Label>
                    <Input
                      id="create-class-term"
                      value={term}
                      onChange={(e) => setTerm(e.target.value)}
                      placeholder="2026.2"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-class-description">
                      Description (optional)
                    </Label>
                    <textarea
                      id="create-class-description"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Schedule notes and cohort details"
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                  {formError ? (
                    <p role="alert" className="text-sm text-destructive">
                      {formError}
                    </p>
                  ) : null}
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCreateOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? 'Creating...' : 'Save class'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          ) : undefined
        }
      />

      {feedback ? (
        <p
          role="status"
          className="rounded-md border border-border bg-card px-4 py-3 text-sm text-foreground"
        >
          {feedback}
        </p>
      ) : null}

      {loading ? <LoadingState label="Loading classes..." /> : null}

      {!loading && error ? (
        <ErrorState
          title="Unable to load classes"
          message={error}
          onRetry={triggerReload}
        />
      ) : null}

      {!loading && !error && !membership ? (
        <ErrorState
          title="Institution access not found"
          message="You do not hold an active membership in this institution."
        />
      ) : null}

      {!loading &&
      !error &&
      membership &&
      isManager &&
      courses.length === 0 &&
      classes.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
          title="Create a course first"
          description="Every class belongs to a course. Add a course in the catalog before creating classes."
          action={
            <Button asChild>
              <Link href={`/${institutionSlug}/courses`}>Go to courses</Link>
            </Button>
          }
        />
      ) : null}

      {!loading &&
      !error &&
      membership &&
      !(isManager && courses.length === 0) &&
      classes.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" aria-hidden="true" />}
          title="No classes available"
          description={
            isManager
              ? 'Create your first class to assign teachers, enroll students, and organize lessons.'
              : membership.role === 'TEACHER'
                ? 'You have not been assigned to any classes yet.'
                : 'You are not enrolled in any classes yet.'
          }
          action={
            isManager ? (
              <Button onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Create class
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {!loading && !error && membership && classes.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {classes.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    {item.courseCode
                      ? `${item.courseCode} · ${item.courseTitle}`
                      : item.courseTitle}
                  </Badge>
                  {item.term ? (
                    <Badge variant="secondary">{item.term}</Badge>
                  ) : null}
                </div>
                <CardTitle className="pt-1 text-lg">{item.name}</CardTitle>
                <CardDescription>
                  {item.description || 'No description provided.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-0">
                <div className="flex flex-wrap items-center gap-2">
                  {membership.role !== 'STUDENT' ? (
                    <Button asChild size="sm">
                      <Link href={`/${institutionSlug}/classes/${item.id}`}>
                        Manage class
                      </Link>
                    </Button>
                  ) : null}
                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={`/${institutionSlug}/classes/${item.id}/lessons`}
                    >
                      {membership.role === 'STUDENT'
                        ? 'Open lessons'
                        : 'Lessons'}
                    </Link>
                  </Button>
                </div>

                {isManager ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Edit ${item.name}`}
                      onClick={() => openEditDialog(item)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => setPendingDelete(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      <Dialog
        open={editingClass !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingClass(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit class</DialogTitle>
            <DialogDescription>
              Update course link, class name, term, or description.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => void handleUpdate(e)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="edit-class-course">Course</Label>
              <select
                id="edit-class-course"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code
                      ? `${course.code} — ${course.title}`
                      : course.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-class-name">Class name</Label>
              <Input
                id="edit-class-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-class-term">Term (optional)</Label>
              <Input
                id="edit-class-term"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-class-description">
                Description (optional)
              </Label>
              <textarea
                id="edit-class-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            {formError ? (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingClass(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Update class'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
            <DialogTitle>Delete class</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `Delete "${pendingDelete.name}"? Assigned teachers, student enrollments, and lessons in this class will be removed.`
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
