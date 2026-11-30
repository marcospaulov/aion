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
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  Link2,
  Pencil,
  Video,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import type {
  ClassSummary,
  LessonSummary,
  MaterialSummary,
  MaterialType,
  UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { fetchClass } from '../../classes/api/classes-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import { fetchClassLessons } from '../../lessons/api/lessons-api';
import { fetchLessonMaterials } from '../api/materials-api';
import { ExternalLinkCard } from './external-link-card';
import { MarkdownViewer } from './markdown-viewer';
import { YoutubeEmbed } from './youtube-embed';

const TYPE_LABELS: Record<MaterialType, string> = {
  MARKDOWN: 'Notes',
  YOUTUBE: 'Video',
  EXTERNAL_LINK: 'Resource',
};

function TypeBadge({ type }: { type: MaterialType }) {
  const icon =
    type === 'MARKDOWN' ? (
      <FileText className="h-3 w-3" aria-hidden="true" />
    ) : type === 'YOUTUBE' ? (
      <Video className="h-3 w-3" aria-hidden="true" />
    ) : (
      <Link2 className="h-3 w-3" aria-hidden="true" />
    );

  return (
    <Badge variant="secondary" className="gap-1">
      {icon}
      {TYPE_LABELS[type]}
    </Badge>
  );
}

export function LessonMaterialsList({
  materials,
  loading,
  error,
  onRetry,
}: {
  materials: MaterialSummary[];
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}) {
  if (loading) {
    return <LoadingState label="Loading learning materials..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load learning materials"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  if (materials.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
        title="No learning materials yet"
        description="Your teacher has not attached materials to this lesson yet."
      />
    );
  }

  return (
    <ol className="space-y-6">
      {materials.map((material, index) => (
        <li
          key={material.id}
          className="space-y-3 rounded-lg border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">
              <span className="mr-2 text-xs font-medium text-muted-foreground">
                {index + 1}.
              </span>
              {material.title}
            </h3>
            <TypeBadge type={material.type} />
          </div>

          {material.type === 'MARKDOWN' && material.contentMarkdown ? (
            <MarkdownViewer content={material.contentMarkdown} />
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
  );
}

export function LessonViewer({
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
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [materials, setMaterials] = useState<MaterialSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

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

        const [currentClass, classLessons, lessonMaterials] = await Promise.all(
          [
            fetchClass(request, matched.institutionId, classId),
            fetchClassLessons(request, matched.institutionId, classId),
            fetchLessonMaterials(request, matched.institutionId, lessonId),
          ],
        );

        if (!cancelled) {
          setClassItem(currentClass);
          setLessons(classLessons);
          setMaterials(lessonMaterials);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load lesson',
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
    setReloadKey((prev) => prev + 1);
  }

  if (loading) {
    return <LoadingState label="Loading lesson..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load lesson"
        message={error}
        onRetry={triggerReload}
      />
    );
  }

  const currentIndex = lessons.findIndex((item) => item.id === lessonId);
  const currentLesson = currentIndex >= 0 ? lessons[currentIndex] : null;

  if (!membership || !classItem || !currentLesson) {
    return (
      <ErrorState
        title="Lesson not found"
        message="This lesson is unavailable or you do not have access to it."
      />
    );
  }

  const previousLesson = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;
  const canAuthor = membership.role !== 'STUDENT';

  return (
    <div className="space-y-6">
      <PageHeader
        title={currentLesson.title}
        description={
          classItem.courseCode
            ? `${classItem.courseCode} · ${classItem.courseTitle} — ${classItem.name}`
            : `${classItem.courseTitle} — ${classItem.name}`
        }
        badge={
          <Badge variant="outline">
            Lesson {currentIndex + 1} of {lessons.length}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes/${classId}/lessons`}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                All lessons
              </Link>
            </Button>
            {canAuthor ? (
              <Button asChild size="sm">
                <Link
                  href={`/${institutionSlug}/classes/${classId}/lessons/${lessonId}/edit`}
                >
                  <Pencil className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Edit materials
                </Link>
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Lesson sequence</CardTitle>
            <CardDescription>
              {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-2 pt-0">
            <nav aria-label="Class lessons">
              <ol className="space-y-1">
                {lessons.map((item, index) => {
                  const isCurrent = item.id === currentLesson.id;
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/${institutionSlug}/classes/${classId}/lessons/${item.id}`}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={
                          isCurrent
                            ? 'flex w-full items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
                            : 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
                        }
                      >
                        <span className="text-xs font-semibold">
                          {index + 1}.
                        </span>
                        <span className="truncate">{item.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {currentLesson.summary ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {currentLesson.summary}
                </p>
              </CardContent>
            </Card>
          ) : null}

          <section aria-label="Learning materials" className="space-y-4">
            <LessonMaterialsList
              materials={materials}
              loading={false}
              error={null}
              onRetry={triggerReload}
            />
          </section>

          <nav
            aria-label="Lesson navigation"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"
          >
            {previousLesson ? (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`/${institutionSlug}/classes/${classId}/lessons/${previousLesson.id}`}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                  Previous: {previousLesson.title}
                </Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" size="sm" disabled>
                <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                Previous lesson
              </Button>
            )}

            {nextLesson ? (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`/${institutionSlug}/classes/${classId}/lessons/${nextLesson.id}`}
                >
                  Next: {nextLesson.title}
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" size="sm" disabled>
                Next lesson
                <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </nav>
        </div>
      </div>
    </div>
  );
}
