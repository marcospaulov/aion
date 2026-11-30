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
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  FileText,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import {
  MATERIAL_TYPES,
  type ClassSummary,
  type LessonSummary,
  type MaterialSummary,
  type MaterialType,
  type UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { fetchClass } from '../../classes/api/classes-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import { fetchLesson } from '../../lessons/api/lessons-api';
import {
  createMaterial,
  deleteMaterial,
  fetchLessonMaterials,
  reorderLessonMaterials,
  updateMaterial,
} from '../api/materials-api';
import {
  extractYoutubeVideoIdFromUrl,
  getYoutubeWatchUrl,
  isSafeHttpsUrl,
} from '../lib/material-validation';
import { ExternalLinkCard } from './external-link-card';
import { MarkdownViewer } from './markdown-viewer';
import { YoutubeEmbed } from './youtube-embed';

interface MaterialFormErrors {
  title?: string;
  contentMarkdown?: string;
  youtubeUrl?: string;
  externalUrl?: string;
  submit?: string;
}

const MATERIAL_TYPE_LABELS: Record<MaterialType, string> = {
  MARKDOWN: 'Markdown notes',
  YOUTUBE: 'YouTube video',
  EXTERNAL_LINK: 'External link',
};

function MaterialTypeIcon({ type }: { type: MaterialType }) {
  switch (type) {
    case 'MARKDOWN':
      return <FileText className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'YOUTUBE':
      return <Video className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'EXTERNAL_LINK':
      return <Link2 className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

export function MaterialAuthoringView({
  institutionSlug,
  classId,
  lessonId,
}: {
  institutionSlug: string;
  classId: string;
  lessonId: string;
}) {
  const { isLoaded, request } = useAuthenticatedApi();
  const [membership, setMembership] = useState<UserMembershipSummary | null>(
    null,
  );
  const [classItem, setClassItem] = useState<ClassSummary | null>(null);
  const [lesson, setLesson] = useState<LessonSummary | null>(null);
  const [materials, setMaterials] = useState<MaterialSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [editingMaterial, setEditingMaterial] =
    useState<MaterialSummary | null>(null);
  const [type, setType] = useState<MaterialType>('MARKDOWN');
  const [title, setTitle] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [markdownPreview, setMarkdownPreview] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [fieldErrors, setFieldErrors] = useState<MaterialFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [reordering, setReordering] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<MaterialSummary | null>(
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
          setError(null);
          return;
        }

        const [currentClass, currentLesson, materialRows] = await Promise.all([
          fetchClass(request, matched.institutionId, classId),
          fetchLesson(request, matched.institutionId, lessonId),
          fetchLessonMaterials(request, matched.institutionId, lessonId),
        ]);

        if (!cancelled) {
          setClassItem(currentClass);
          setLesson(currentLesson);
          setMaterials(materialRows);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load lesson materials',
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
  }, [classId, institutionSlug, isLoaded, lessonId, request, reloadKey]);

  function triggerReload() {
    setLoading(true);
    setError(null);
    setActionError(null);
    setReloadKey((prev) => prev + 1);
  }

  function resetForm() {
    setEditingMaterial(null);
    setType('MARKDOWN');
    setTitle('');
    setContentMarkdown('');
    setMarkdownPreview(false);
    setYoutubeUrl('');
    setExternalUrl('');
    setFieldErrors({});
  }

  function startEditing(material: MaterialSummary) {
    setEditingMaterial(material);
    setType(material.type);
    setTitle(material.title);
    setContentMarkdown(material.contentMarkdown ?? '');
    setMarkdownPreview(false);
    setYoutubeUrl(
      material.youtubeVideoId
        ? getYoutubeWatchUrl(material.youtubeVideoId)
        : '',
    );
    setExternalUrl(material.externalUrl ?? '');
    setFieldErrors({});
    setActionError(null);
    setFeedback(null);
  }

  function validateForm(): MaterialFormErrors {
    const errors: MaterialFormErrors = {};
    if (!title.trim()) {
      errors.title = 'Material title is required.';
    }

    if (type === 'MARKDOWN') {
      if (!contentMarkdown.trim()) {
        errors.contentMarkdown = 'Markdown content cannot be empty.';
      }
    } else if (type === 'YOUTUBE') {
      if (!extractYoutubeVideoIdFromUrl(youtubeUrl)) {
        errors.youtubeUrl =
          'Enter a valid https:// YouTube URL (youtube.com/watch?v=... or youtu.be/...).';
      }
    } else if (type === 'EXTERNAL_LINK') {
      if (!isSafeHttpsUrl(externalUrl)) {
        errors.externalUrl = 'Enter a valid https:// external URL.';
      }
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership) {
      return;
    }

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setActionError(null);
    setFeedback(null);

    const payload =
      type === 'MARKDOWN'
        ? {
            type,
            title: title.trim(),
            contentMarkdown: contentMarkdown.trim(),
          }
        : type === 'YOUTUBE'
          ? {
              type,
              title: title.trim(),
              youtubeUrl: youtubeUrl.trim(),
            }
          : {
              type,
              title: title.trim(),
              externalUrl: externalUrl.trim(),
            };

    try {
      if (editingMaterial) {
        const updated = await updateMaterial(
          request,
          membership.institutionId,
          editingMaterial.id,
          payload,
        );
        setMaterials((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        setFeedback(`Updated material "${updated.title}".`);
      } else {
        const created = await createMaterial(
          request,
          membership.institutionId,
          lessonId,
          payload,
        );
        setMaterials((prev) => [...prev, created]);
        setFeedback(`Added material "${created.title}".`);
      }
      resetForm();
    } catch (err) {
      setFieldErrors({
        submit: err instanceof Error ? err.message : 'Failed to save material.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    if (!membership) {
      return;
    }
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= materials.length) {
      return;
    }

    const reordered = [...materials];
    const [moved] = reordered.splice(index, 1);
    if (!moved) {
      return;
    }
    reordered.splice(targetIndex, 0, moved);

    setReordering(true);
    setActionError(null);
    setFeedback(null);
    try {
      const updated = await reorderLessonMaterials(
        request,
        membership.institutionId,
        lessonId,
        { materialIds: reordered.map((item) => item.id) },
      );
      setMaterials(updated);
      setFeedback('Updated material order.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reorder materials.',
      );
    } finally {
      setReordering(false);
    }
  }

  async function handleConfirmDelete() {
    if (!membership || !pendingDelete) {
      return;
    }

    setDeleting(true);
    setActionError(null);
    setFeedback(null);
    try {
      await deleteMaterial(request, membership.institutionId, pendingDelete.id);
      setMaterials((prev) =>
        prev
          .filter((item) => item.id !== pendingDelete.id)
          .map((item, idx) => ({ ...item, position: idx })),
      );
      if (editingMaterial?.id === pendingDelete.id) {
        resetForm();
      }
      setFeedback(`Deleted material "${pendingDelete.title}".`);
      setPendingDelete(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete material.',
      );
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading lesson materials..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load lesson materials"
        message={error}
        onRetry={triggerReload}
      />
    );
  }

  if (!membership || !classItem || !lesson) {
    return (
      <ErrorState
        title="Lesson not found"
        message="You do not have access to this lesson in the active institution."
      />
    );
  }

  if (membership.role === 'STUDENT') {
    return (
      <ErrorState
        title="Authoring restricted"
        message="Only assigned teachers and institution managers can author lesson materials."
      />
    );
  }

  const previewYoutubeId = extractYoutubeVideoIdFromUrl(youtubeUrl);
  const previewExternalUrlValid = isSafeHttpsUrl(externalUrl);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${lesson.title} — Materials`}
        description={`${classItem.name} · ${classItem.courseTitle}`}
        badge={
          <Badge variant={lesson.isPublished ? 'default' : 'secondary'}>
            {lesson.isPublished ? 'Published' : 'Draft'}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes/${classId}/lessons`}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Lessons
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link
                href={`/${institutionSlug}/classes/${classId}/lessons/${lessonId}`}
              >
                <Eye className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Student view
              </Link>
            </Button>
          </div>
        }
      />

      {actionError ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {actionError}
        </p>
      ) : null}

      {feedback ? (
        <p
          role="status"
          className="rounded-md border border-border bg-secondary/40 px-3 py-2 text-sm text-foreground"
        >
          {feedback}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-lg">
              {editingMaterial ? 'Edit material' : 'Add learning material'}
            </CardTitle>
            <CardDescription>
              Attach Markdown notes, YouTube videos, or secure https:// links to
              this lesson.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="space-y-4"
              noValidate
            >
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-foreground">
                  Material type
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {MATERIAL_TYPES.map((option) => {
                    const selected = type === option;
                    return (
                      <Button
                        key={option}
                        type="button"
                        variant={selected ? 'default' : 'outline'}
                        size="sm"
                        aria-pressed={selected}
                        onClick={() => {
                          setType(option);
                          setFieldErrors({});
                        }}
                        className="justify-start gap-1.5"
                      >
                        <MaterialTypeIcon type={option} />
                        <span>{MATERIAL_TYPE_LABELS[option]}</span>
                      </Button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-1.5">
                <Label htmlFor="material-title">Material title</Label>
                <Input
                  id="material-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Lecture Summary"
                  aria-invalid={Boolean(fieldErrors.title)}
                  aria-describedby={
                    fieldErrors.title ? 'material-title-error' : undefined
                  }
                />
                {fieldErrors.title ? (
                  <p
                    id="material-title-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.title}
                  </p>
                ) : null}
              </div>

              {type === 'MARKDOWN' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="material-markdown">Markdown content</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setMarkdownPreview((prev) => !prev)}
                    >
                      {markdownPreview ? 'Edit Markdown' : 'Preview Markdown'}
                    </Button>
                  </div>

                  {markdownPreview ? (
                    <div className="min-h-40 rounded-md border border-border bg-secondary/20 p-3">
                      {contentMarkdown.trim() ? (
                        <MarkdownViewer content={contentMarkdown} />
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Nothing to preview yet.
                        </p>
                      )}
                    </div>
                  ) : (
                    <textarea
                      id="material-markdown"
                      rows={7}
                      value={contentMarkdown}
                      onChange={(e) => setContentMarkdown(e.target.value)}
                      placeholder={
                        '# Key Concepts\n\n- First takeaway\n- Second takeaway'
                      }
                      aria-invalid={Boolean(fieldErrors.contentMarkdown)}
                      aria-describedby={
                        fieldErrors.contentMarkdown
                          ? 'material-markdown-error'
                          : undefined
                      }
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  )}
                  {fieldErrors.contentMarkdown ? (
                    <p
                      id="material-markdown-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {fieldErrors.contentMarkdown}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {type === 'YOUTUBE' ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="material-youtube-url">YouTube URL</Label>
                    <Input
                      id="material-youtube-url"
                      type="url"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      aria-invalid={Boolean(fieldErrors.youtubeUrl)}
                      aria-describedby={
                        fieldErrors.youtubeUrl
                          ? 'material-youtube-error'
                          : undefined
                      }
                    />
                    {fieldErrors.youtubeUrl ? (
                      <p
                        id="material-youtube-error"
                        role="alert"
                        className="text-xs text-destructive"
                      >
                        {fieldErrors.youtubeUrl}
                      </p>
                    ) : null}
                  </div>

                  {previewYoutubeId ? (
                    <div className="space-y-1.5">
                      <p className="text-xs text-muted-foreground">
                        Detected video ID:{' '}
                        <code className="rounded bg-secondary px-1 py-0.5 font-mono text-foreground">
                          {previewYoutubeId}
                        </code>
                      </p>
                      <YoutubeEmbed
                        videoId={previewYoutubeId}
                        title={title.trim() || 'YouTube preview'}
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {type === 'EXTERNAL_LINK' ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="material-external-url">
                      External HTTPS URL
                    </Label>
                    <Input
                      id="material-external-url"
                      type="url"
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://developer.mozilla.org/..."
                      aria-invalid={Boolean(fieldErrors.externalUrl)}
                      aria-describedby={
                        fieldErrors.externalUrl
                          ? 'material-external-error'
                          : undefined
                      }
                    />
                    {fieldErrors.externalUrl ? (
                      <p
                        id="material-external-error"
                        role="alert"
                        className="text-xs text-destructive"
                      >
                        {fieldErrors.externalUrl}
                      </p>
                    ) : null}
                  </div>

                  {previewExternalUrlValid ? (
                    <ExternalLinkCard
                      title={title.trim() || 'External resource preview'}
                      url={externalUrl.trim()}
                    />
                  ) : null}
                </div>
              ) : null}

              {fieldErrors.submit ? (
                <p role="alert" className="text-sm text-destructive">
                  {fieldErrors.submit}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button type="submit" disabled={submitting}>
                  <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  {submitting
                    ? 'Saving...'
                    : editingMaterial
                      ? 'Save changes'
                      : 'Add material'}
                </Button>
                {editingMaterial ? (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel edit
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lesson materials</CardTitle>
            <CardDescription>
              {materials.length}{' '}
              {materials.length === 1 ? 'material' : 'materials'} in display
              order
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {materials.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" aria-hidden="true" />}
                title="No materials yet"
                description="Use the form to add Markdown notes, YouTube videos, or external links."
              />
            ) : (
              <ol className="space-y-4">
                {materials.map((material, index) => (
                  <li
                    key={material.id}
                    className="space-y-3 rounded-md border border-border p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-muted-foreground">
                            #{index + 1}
                          </span>
                          <Badge variant="secondary" className="gap-1">
                            <MaterialTypeIcon type={material.type} />
                            {MATERIAL_TYPE_LABELS[material.type]}
                          </Badge>
                        </div>
                        <h3 className="text-base font-medium text-foreground">
                          {material.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={reordering || index === 0}
                          aria-label={`Move ${material.title} up`}
                          onClick={() => void handleMove(index, -1)}
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={
                            reordering || index === materials.length - 1
                          }
                          aria-label={`Move ${material.title} down`}
                          onClick={() => void handleMove(index, 1)}
                        >
                          <ArrowDown
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Edit ${material.title}`}
                          onClick={() => startEditing(material)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Delete ${material.title}`}
                          onClick={() => setPendingDelete(material)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    {material.type === 'MARKDOWN' &&
                    material.contentMarkdown ? (
                      <div className="rounded-md bg-secondary/20 p-3">
                        <MarkdownViewer content={material.contentMarkdown} />
                      </div>
                    ) : null}

                    {material.type === 'YOUTUBE' ? (
                      <YoutubeEmbed
                        videoId={material.youtubeVideoId}
                        title={material.title}
                      />
                    ) : null}

                    {material.type === 'EXTERNAL_LINK' ? (
                      <ExternalLinkCard
                        title={material.title}
                        url={material.externalUrl}
                      />
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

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
            <DialogTitle>Delete material?</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `This will permanently remove "${pendingDelete.title}" from this lesson.`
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
              {deleting ? 'Deleting...' : 'Delete material'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
