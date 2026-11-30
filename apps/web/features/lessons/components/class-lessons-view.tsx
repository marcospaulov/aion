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
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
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
  UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { fetchClass } from '../../classes/api/classes-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import { fetchLessonMaterials } from '../../materials/api/materials-api';
import { LessonMaterialsList } from '../../materials/components/lesson-viewer';
import { fetchClassLessons } from '../api/lessons-api';
import { LessonsOrganizer } from './lessons-organizer';

export function ClassLessonsView({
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
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [materials, setMaterials] = useState<MaterialSummary[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsError, setMaterialsError] = useState<string | null>(null);
  const [materialsReloadKey, setMaterialsReloadKey] = useState(0);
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
          setClassItem(null);
          setLessons([]);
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
          const lessonRows = await fetchClassLessons(
            request,
            matched.institutionId,
            classId,
          );
          if (!cancelled) {
            setLessons(lessonRows);
            setSelectedLessonId(lessonRows[0]?.id ?? null);
            setError(null);
          }
        } else {
          setLessons([]);
          setSelectedLessonId(null);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load class lessons',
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
    setReloadKey((prev) => prev + 1);
  }

  useEffect(() => {
    if (
      !isLoaded ||
      !membership ||
      membership.role !== 'STUDENT' ||
      !selectedLessonId
    ) {
      return;
    }

    const activeInstitutionId = membership.institutionId;
    const activeLessonId = selectedLessonId;
    let cancelled = false;

    async function loadMaterials() {
      setMaterialsLoading(true);
      setMaterialsError(null);
      try {
        const rows = await fetchLessonMaterials(
          request,
          activeInstitutionId,
          activeLessonId,
        );
        if (!cancelled) {
          setMaterials(rows);
          setMaterialsError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setMaterials([]);
          setMaterialsError(
            err instanceof Error
              ? err.message
              : 'Failed to load learning materials',
          );
        }
      } finally {
        if (!cancelled) {
          setMaterialsLoading(false);
        }
      }
    }

    void loadMaterials();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, membership, request, selectedLessonId, materialsReloadKey]);

  if (loading) {
    return <LoadingState label="Loading class lessons..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load lessons"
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

  const isStudent = membership.role === 'STUDENT';
  const activeIndex = lessons.findIndex((item) => item.id === selectedLessonId);
  const currentLesson =
    (activeIndex >= 0 ? lessons[activeIndex] : lessons[0]) ?? null;
  const currentPosition = activeIndex >= 0 ? activeIndex : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${classItem.name} — Lessons`}
        description={
          classItem.courseCode
            ? `${classItem.courseCode} · ${classItem.courseTitle}`
            : classItem.courseTitle
        }
        badge={
          classItem.term ? (
            <Badge variant="secondary">{classItem.term}</Badge>
          ) : undefined
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/classes`}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Classes
              </Link>
            </Button>
            {!isStudent ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/${institutionSlug}/classes/${classId}`}>
                  Class roster
                </Link>
              </Button>
            ) : null}
          </div>
        }
      />

      {!isStudent ? (
        <LessonsOrganizer
          institutionId={membership.institutionId}
          institutionSlug={institutionSlug}
          classId={classId}
          canEdit={true}
        />
      ) : lessons.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
          title="No published lessons yet"
          description="Your teacher has not published lessons for this class yet."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <Card className="h-fit">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Lesson sequence</CardTitle>
              <CardDescription>
                {lessons.length} published{' '}
                {lessons.length === 1 ? 'lesson' : 'lessons'}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-2 pt-0">
              <nav aria-label="Class lessons">
                <ol className="space-y-1">
                  {lessons.map((lesson, index) => {
                    const isSelected = currentLesson?.id === lesson.id;
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          aria-current={isSelected ? 'step' : undefined}
                          onClick={() => setSelectedLessonId(lesson.id)}
                          className={
                            isSelected
                              ? 'flex w-full items-center gap-2 rounded-md bg-secondary px-3 py-2 text-left text-sm font-medium text-foreground'
                              : 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                          }
                        >
                          <span className="text-xs font-semibold">
                            {index + 1}.
                          </span>
                          <span className="truncate">{lesson.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </CardContent>
          </Card>

          {currentLesson ? (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">
                    Lesson {currentPosition + 1} of {lessons.length}
                  </Badge>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={`/${institutionSlug}/classes/${classId}/lessons/${currentLesson.id}`}
                    >
                      Open full lesson
                    </Link>
                  </Button>
                </div>
                <CardTitle className="pt-1 text-xl">
                  {currentLesson.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <h2 className="text-sm font-medium text-foreground">
                    Overview
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {currentLesson.summary ||
                      'No summary provided for this lesson.'}
                  </p>
                </div>

                <LessonMaterialsList
                  materials={materials}
                  loading={materialsLoading}
                  error={materialsError}
                  onRetry={() => setMaterialsReloadKey((prev) => prev + 1)}
                />

                <div className="flex items-center justify-between border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPosition <= 0}
                    onClick={() => {
                      const prevLesson = lessons[currentPosition - 1];
                      if (prevLesson) {
                        setSelectedLessonId(prevLesson.id);
                      }
                    }}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                    Previous lesson
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPosition >= lessons.length - 1}
                    onClick={() => {
                      const nextLesson = lessons[currentPosition + 1];
                      if (nextLesson) {
                        setSelectedLessonId(nextLesson.id);
                      }
                    }}
                  >
                    Next lesson
                    <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
