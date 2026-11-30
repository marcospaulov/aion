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
import { BookOpen, GraduationCap, Users } from 'lucide-react';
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
  CourseSummary,
  InstitutionMemberItem,
  UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { fetchClasses } from '../../classes/api/classes-api';
import { fetchCourses } from '../../courses/api/courses-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';
import { InstitutionSettingsCard } from '../../institutions/components/institution-settings-card';
import { fetchMemberships } from '../../memberships/api/memberships-api';

export function RoleDashboard({
  institutionSlug,
}: {
  institutionSlug: string;
}) {
  const { isLoaded, request } = useAuthenticatedApi();
  const [membership, setMembership] = useState<UserMembershipSummary | null>(
    null,
  );
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [classes, setClasses] = useState<ClassSummary[]>([]);
  const [members, setMembers] = useState<InstitutionMemberItem[]>([]);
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
          setCourses([]);
          setClasses([]);
          setMembers([]);
          setError(null);
          return;
        }

        const [classRows, courseRows, memberRows] = await Promise.all([
          fetchClasses(request, matched.institutionId),
          matched.role === 'MANAGER' || matched.role === 'TEACHER'
            ? fetchCourses(request, matched.institutionId)
            : Promise.resolve<CourseSummary[]>([]),
          matched.role === 'MANAGER'
            ? fetchMemberships(request, matched.institutionId)
            : Promise.resolve<InstitutionMemberItem[]>([]),
        ]);

        if (!cancelled) {
          setClasses(classRows);
          setCourses(courseRows);
          setMembers(memberRows);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load dashboard',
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

  if (loading) {
    return <LoadingState label="Loading workspace dashboard..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        message={error}
        onRetry={triggerReload}
      />
    );
  }

  if (!membership) {
    return (
      <ErrorState
        title="Institution access not found"
        message="You do not hold an active membership in this institution."
      />
    );
  }

  const isManager = membership.role === 'MANAGER';
  const isTeacher = membership.role === 'TEACHER';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={
          isManager
            ? `Academic overview and institution settings for ${membership.institutionName}.`
            : isTeacher
              ? `Your assigned teaching classes at ${membership.institutionName}.`
              : `Your enrolled classes and lessons at ${membership.institutionName}.`
        }
        badge={
          <Badge variant={isManager ? 'default' : 'secondary'}>
            {membership.role}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isManager || isTeacher ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/${institutionSlug}/courses`}>Courses</Link>
              </Button>
            ) : null}
            <Button asChild size="sm">
              <Link href={`/${institutionSlug}/classes`}>
                {isManager
                  ? 'Manage classes'
                  : isTeacher
                    ? 'My assigned classes'
                    : 'My classes'}
              </Link>
            </Button>
          </div>
        }
      />

      {isManager ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Courses</CardDescription>
                <CardTitle className="text-2xl">{courses.length}</CardTitle>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${institutionSlug}/courses`}>
                    <BookOpen className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Manage courses
                  </Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Classes</CardDescription>
                <CardTitle className="text-2xl">{classes.length}</CardTitle>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${institutionSlug}/classes`}>
                    <GraduationCap
                      className="mr-1.5 h-4 w-4"
                      aria-hidden="true"
                    />
                    Manage classes
                  </Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Members</CardDescription>
                <CardTitle className="text-2xl">{members.length}</CardTitle>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${institutionSlug}/members`}>
                    <Users className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Manage members
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <InstitutionSettingsCard institutionSlug={institutionSlug} />
        </>
      ) : null}

      {isTeacher ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">
              Assigned classes
            </h2>
            <p className="text-sm text-muted-foreground">
              {courses.length} institution{' '}
              {courses.length === 1 ? 'course' : 'courses'} available
            </p>
          </div>
          {classes.length === 0 ? (
            <EmptyState
              icon={<GraduationCap className="h-5 w-5" aria-hidden="true" />}
              title="No assigned classes yet"
              description="An institution manager can assign you to classes so you can manage enrollments and lessons."
            />
          ) : (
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
                      {item.description || 'Manage roster and lesson sequence.'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap items-center gap-2 pt-0">
                    <Button asChild size="sm">
                      <Link href={`/${institutionSlug}/classes/${item.id}`}>
                        Manage roster & lessons
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={`/${institutionSlug}/classes/${item.id}/lessons`}
                      >
                        Lessons
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {membership.role === 'STUDENT' ? (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">
            Enrolled classes
          </h2>
          {classes.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
              title="You are not enrolled in any classes yet"
              description="Once a manager or teacher enrolls you in a class, your lessons will appear here."
            />
          ) : (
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
                      {item.description || 'Access published class lessons.'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button asChild size="sm">
                      <Link
                        href={`/${institutionSlug}/classes/${item.id}/lessons`}
                      >
                        Open lessons
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
