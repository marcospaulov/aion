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
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import type {
  CourseSummary,
  UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import {
  createCourse,
  deleteCourse,
  fetchCourses,
  updateCourse,
} from '../api/courses-api';

export function CoursesManager({
  institutionSlug,
}: {
  institutionSlug: string;
}) {
  const { isLoaded, request } = useAuthenticatedApi();
  const [membership, setMembership] = useState<UserMembershipSummary | null>(
    null,
  );
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseSummary | null>(
    null,
  );
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<CourseSummary | null>(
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
        if (!matched || matched.role === 'STUDENT') {
          setCourses([]);
          setError(null);
          return;
        }

        const list = await fetchCourses(request, matched.institutionId);
        if (!cancelled) {
          setCourses(list);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load courses',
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
    setTitle('');
    setCode('');
    setDescription('');
    setFormError(null);
    setCreateOpen(true);
  }

  function openEditDialog(course: CourseSummary) {
    setTitle(course.title);
    setCode(course.code ?? '');
    setDescription(course.description ?? '');
    setFormError(null);
    setEditingCourse(course);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership) {
      return;
    }

    setFormError(null);
    setActionFeedback(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Course title is required.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createCourse(request, membership.institutionId, {
        title: trimmedTitle,
        ...(code.trim() ? { code: code.trim() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
      });
      setCourses((prev) => [...prev, created]);
      setCreateOpen(false);
      setActionFeedback(`Created course "${created.title}".`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not create course',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership || !editingCourse) {
      return;
    }

    setFormError(null);
    setActionFeedback(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Course title is required.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateCourse(
        request,
        membership.institutionId,
        editingCourse.id,
        {
          title: trimmedTitle,
          code: code.trim() || null,
          description: description.trim() || null,
        },
      );
      setCourses((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditingCourse(null);
      setActionFeedback(`Updated course "${updated.title}".`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not update course',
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
    setActionFeedback(null);
    try {
      await deleteCourse(request, membership.institutionId, pendingDelete.id);
      setCourses((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      setActionFeedback(`Deleted course "${pendingDelete.title}".`);
      setPendingDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete course');
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const isManager = membership?.role === 'MANAGER';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses"
        description={
          membership
            ? `Curriculum catalog for ${membership.institutionName}.`
            : `Courses for ${institutionSlug}.`
        }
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
                <Button onClick={openCreateDialog}>
                  <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Create course
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create course</DialogTitle>
                  <DialogDescription>
                    Define a subject or curriculum blueprint that classes can be
                    offered under.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={(e) => void handleCreate(e)}
                  className="space-y-4"
                  noValidate
                >
                  <div className="space-y-2">
                    <Label htmlFor="create-course-title">Course title</Label>
                    <Input
                      id="create-course-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Foundations of Physics"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-course-code">
                      Course code (optional)
                    </Label>
                    <Input
                      id="create-course-code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="PHYS-101"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="create-course-description">
                      Description (optional)
                    </Label>
                    <textarea
                      id="create-course-description"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Core syllabus and learning outcomes"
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
                      {submitting ? 'Creating...' : 'Save course'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          ) : undefined
        }
      />

      {actionFeedback ? (
        <p
          role="status"
          className="rounded-md border border-border bg-card px-4 py-3 text-sm text-foreground"
        >
          {actionFeedback}
        </p>
      ) : null}

      {loading ? <LoadingState label="Loading courses..." /> : null}

      {!loading && error ? (
        <ErrorState
          title="Unable to load courses"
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

      {!loading && !error && membership?.role === 'STUDENT' ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
          title="Course catalog is managed by staff"
          description="View your enrolled classes to access lessons and learning materials."
          action={
            <Button asChild variant="outline">
              <Link href={`/${institutionSlug}/classes`}>Go to classes</Link>
            </Button>
          }
        />
      ) : null}

      {!loading &&
      !error &&
      membership &&
      membership.role !== 'STUDENT' &&
      courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
          title="No courses yet"
          description={
            isManager
              ? 'Create your first course to start organizing classes and lessons.'
              : 'No courses have been added to this institution yet.'
          }
          action={
            isManager ? (
              <Button onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Create course
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {!loading &&
      !error &&
      membership &&
      membership.role !== 'STUDENT' &&
      courses.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <Card key={course.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-lg">{course.title}</CardTitle>
                      {course.code ? (
                        <Badge variant="outline">{course.code}</Badge>
                      ) : null}
                    </div>
                    <CardDescription>
                      {course.description || 'No description provided.'}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-0">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${institutionSlug}/classes`}>View classes</Link>
                </Button>
                {isManager ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Edit ${course.title}`}
                      onClick={() => openEditDialog(course)}
                    >
                      <Pencil
                        className="mr-1.5 h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Delete ${course.title}`}
                      onClick={() => setPendingDelete(course)}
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
        open={editingCourse !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingCourse(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit course</DialogTitle>
            <DialogDescription>
              Update course title, code, or curriculum summary.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => void handleUpdate(e)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="edit-course-title">Course title</Label>
              <Input
                id="edit-course-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-course-code">Course code (optional)</Label>
              <Input
                id="edit-course-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-course-description">
                Description (optional)
              </Label>
              <textarea
                id="edit-course-description"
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
                onClick={() => setEditingCourse(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Update course'}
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
            <DialogTitle>Delete course</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `Delete "${pendingDelete.title}"? All classes and lessons under this course will also be removed.`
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
