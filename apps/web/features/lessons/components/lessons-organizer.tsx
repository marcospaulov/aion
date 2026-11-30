'use client';

import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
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
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  EyeOff,
  FileText,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../../shared/components';
import type { LessonSummary } from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import {
  createLesson,
  deleteLesson,
  fetchClassLessons,
  reorderClassLessons,
  updateLesson,
} from '../api/lessons-api';

export function LessonsOrganizer({
  institutionId,
  institutionSlug,
  classId,
  canEdit,
}: {
  institutionId: string;
  institutionSlug?: string;
  classId: string;
  canEdit: boolean;
}) {
  const { isLoaded, request } = useAuthenticatedApi();
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonSummary | null>(
    null,
  );
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reordering, setReordering] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<LessonSummary | null>(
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
        const rows = await fetchClassLessons(request, institutionId, classId);
        if (!cancelled) {
          setLessons(rows);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load lessons',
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
  }, [classId, institutionId, isLoaded, request, reloadKey]);

  function triggerReload() {
    setLoading(true);
    setError(null);
    setActionError(null);
    setReloadKey((prev) => prev + 1);
  }

  function openCreateDialog() {
    setTitle('');
    setSummary('');
    setIsPublished(false);
    setFormError(null);
    setCreateOpen(true);
  }

  function openEditDialog(lesson: LessonSummary) {
    setTitle(lesson.title);
    setSummary(lesson.summary ?? '');
    setIsPublished(lesson.isPublished);
    setFormError(null);
    setEditingLesson(lesson);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFeedback(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Lesson title is required.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createLesson(request, institutionId, classId, {
        title: trimmedTitle,
        ...(summary.trim() ? { summary: summary.trim() } : {}),
        isPublished,
      });
      setLessons((prev) => [...prev, created]);
      setCreateOpen(false);
      setFeedback(`Added lesson "${created.title}".`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not create lesson',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingLesson) {
      return;
    }

    setFormError(null);
    setFeedback(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Lesson title is required.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateLesson(
        request,
        institutionId,
        editingLesson.id,
        {
          title: trimmedTitle,
          summary: summary.trim() || null,
          isPublished,
        },
      );
      setLessons((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditingLesson(null);
      setFeedback(`Updated lesson "${updated.title}".`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not update lesson',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTogglePublish(lesson: LessonSummary) {
    setActionError(null);
    setFeedback(null);
    try {
      const updated = await updateLesson(request, institutionId, lesson.id, {
        isPublished: !lesson.isPublished,
      });
      setLessons((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setFeedback(
        updated.isPublished
          ? `Published "${updated.title}".`
          : `Moved "${updated.title}" to draft.`,
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update lesson status',
      );
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= lessons.length) {
      return;
    }

    const nextOrder = [...lessons];
    const [moved] = nextOrder.splice(index, 1);
    if (!moved) {
      return;
    }
    nextOrder.splice(targetIndex, 0, moved);

    setReordering(true);
    setActionError(null);
    setFeedback(null);
    try {
      const updated = await reorderClassLessons(
        request,
        institutionId,
        classId,
        { lessonIds: nextOrder.map((item) => item.id) },
      );
      setLessons(updated);
      setFeedback('Lesson order updated.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reorder lessons',
      );
    } finally {
      setReordering(false);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) {
      return;
    }

    setDeleting(true);
    setActionError(null);
    setFeedback(null);
    try {
      await deleteLesson(request, institutionId, pendingDelete.id);
      setLessons((prev) =>
        prev
          .filter((item) => item.id !== pendingDelete.id)
          .map((item, idx) => ({ ...item, position: idx })),
      );
      setFeedback(`Deleted lesson "${pendingDelete.title}".`);
      setPendingDelete(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete lesson',
      );
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Lessons</CardTitle>
          <p className="text-sm text-muted-foreground">
            Organize teaching units in sequence and control student visibility.
          </p>
        </div>
        {canEdit ? (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={openCreateDialog}>
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Add lesson
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add lesson</DialogTitle>
                <DialogDescription>
                  Create a new lesson at the end of this class sequence.
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => void handleCreate(e)}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-2">
                  <Label htmlFor="create-lesson-title">Lesson title</Label>
                  <Input
                    id="create-lesson-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Introduction to Kinematics"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-lesson-summary">
                    Summary (optional)
                  </Label>
                  <textarea
                    id="create-lesson-summary"
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Key topics and reading overview"
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 rounded border-input"
                  />
                  <span>Publish immediately for enrolled students</span>
                </label>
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
                    {submitting ? 'Saving...' : 'Save lesson'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-4">
        {actionError ? (
          <p
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {actionError}
          </p>
        ) : null}

        {feedback ? (
          <p
            role="status"
            className="rounded-md border border-border bg-secondary/40 px-4 py-2.5 text-sm text-foreground"
          >
            {feedback}
          </p>
        ) : null}

        {loading ? <LoadingState label="Loading lessons..." /> : null}

        {!loading && error ? (
          <ErrorState
            title="Unable to load lessons"
            message={error}
            onRetry={triggerReload}
          />
        ) : null}

        {!loading && !error && lessons.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
            title="No lessons yet"
            description="Add lessons to structure the learning sequence for this class."
          />
        ) : null}

        {!loading && !error && lessons.length > 0 ? (
          <ol className="divide-y divide-border rounded-md border border-border">
            {lessons.map((lesson, index) => (
              <li
                key={lesson.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      #{index + 1}
                    </span>
                    <p className="font-medium text-foreground">
                      {lesson.title}
                    </p>
                    <Badge
                      variant={lesson.isPublished ? 'default' : 'secondary'}
                    >
                      {lesson.isPublished ? (
                        <>
                          <CheckCircle2
                            className="mr-1 h-3 w-3"
                            aria-hidden="true"
                          />
                          Published
                        </>
                      ) : (
                        <>
                          <EyeOff className="mr-1 h-3 w-3" aria-hidden="true" />
                          Draft
                        </>
                      )}
                    </Badge>
                  </div>
                  {lesson.summary ? (
                    <p className="text-sm text-muted-foreground">
                      {lesson.summary}
                    </p>
                  ) : null}
                </div>

                {canEdit ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={reordering || index === 0}
                      aria-label={`Move ${lesson.title} up`}
                      onClick={() => void handleMove(index, -1)}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={reordering || index === lessons.length - 1}
                      aria-label={`Move ${lesson.title} down`}
                      onClick={() => void handleMove(index, 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    {institutionSlug ? (
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={`/${institutionSlug}/classes/${classId}/lessons/${lesson.id}/edit`}
                        >
                          <FileText
                            className="mr-1 h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Materials
                        </Link>
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleTogglePublish(lesson)}
                    >
                      {lesson.isPublished ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Edit ${lesson.title}`}
                      onClick={() => openEditDialog(lesson)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Delete ${lesson.title}`}
                      onClick={() => setPendingDelete(lesson)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        ) : null}
      </CardContent>

      <Dialog
        open={editingLesson !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingLesson(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit lesson</DialogTitle>
            <DialogDescription>
              Update lesson title, summary, or publication state.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => void handleUpdate(e)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="edit-lesson-title">Lesson title</Label>
              <Input
                id="edit-lesson-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-lesson-summary">Summary (optional)</Label>
              <textarea
                id="edit-lesson-summary"
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-input"
              />
              <span>Published for enrolled students</span>
            </label>
            {formError ? (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingLesson(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Update lesson'}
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
            <DialogTitle>Delete lesson</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `Delete lesson "${pendingDelete.title}"? Remaining lessons will be renumbered automatically.`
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
    </Card>
  );
}
