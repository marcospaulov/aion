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
import { Building2, Plus } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import type {
  CurrentUserProfileResponse,
  InstitutionRole,
  UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import {
  createInstitution,
  fetchCurrentUserProfile,
} from '../api/institutions-api';

const ROLE_BADGE_VARIANT: Record<
  InstitutionRole,
  'default' | 'secondary' | 'outline'
> = {
  MANAGER: 'default',
  TEACHER: 'secondary',
  STUDENT: 'outline',
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function InstitutionSwitcher() {
  const { isLoaded, request } = useAuthenticatedApi();
  const [profile, setProfile] = useState<CurrentUserProfileResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    let cancelled = false;
    async function run() {
      try {
        const data = await fetchCurrentUserProfile(request);
        if (!cancelled) {
          setProfile(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load your institutions',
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
  }, [isLoaded, request, reloadKey]);

  function triggerReload() {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);
    setSubmitError(null);

    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();

    if (!trimmedName) {
      setFieldError('Institution name is required.');
      return;
    }

    if (trimmedSlug && !SLUG_PATTERN.test(trimmedSlug)) {
      setFieldError(
        'Slug must use lowercase letters, numbers, and single hyphens.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await createInstitution(request, {
        name: trimmedName,
        ...(trimmedSlug ? { slug: trimmedSlug } : {}),
      });
      setName('');
      setSlug('');
      setDialogOpen(false);
      triggerReload();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to create institution',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const memberships: UserMembershipSummary[] = profile?.memberships ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institutions"
        description="Select an institution workspace or create a new one."
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                New institution
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create institution</DialogTitle>
                <DialogDescription>
                  Create a new tenant workspace. You will be assigned as its
                  initial Manager.
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => void handleCreate(e)}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-2">
                  <Label htmlFor="institution-name">Institution name</Label>
                  <Input
                    id="institution-name"
                    name="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alpha Academy"
                    aria-invalid={fieldError ? 'true' : undefined}
                    aria-describedby={
                      fieldError ? 'institution-name-error' : undefined
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="institution-slug">URL slug (optional)</Label>
                  <Input
                    id="institution-slug"
                    name="slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="alpha-academy"
                  />
                </div>
                {fieldError ? (
                  <p
                    id="institution-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {fieldError}
                  </p>
                ) : null}
                {submitError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {submitError}
                  </p>
                ) : null}
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Creating...' : 'Create institution'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading your institutions..." /> : null}

      {!loading && error ? (
        <ErrorState
          title="Unable to load institutions"
          message={error}
          onRetry={triggerReload}
        />
      ) : null}

      {!loading && !error && memberships.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
          title="No institution memberships yet"
          description="Create your first institution or ask an Institution Manager to invite you."
          action={
            <Button onClick={() => setDialogOpen(true)}>
              Create institution
            </Button>
          }
        />
      ) : null}

      {!loading && !error && memberships.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {memberships.map((membership) => (
            <Card key={membership.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-lg">
                    {membership.institutionName}
                  </CardTitle>
                  <Badge variant={ROLE_BADGE_VARIANT[membership.role]}>
                    {membership.role}
                  </Badge>
                </div>
                <CardDescription>/{membership.institutionSlug}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild className="w-full" variant="outline">
                  <Link href={`/${membership.institutionSlug}/dashboard`}>
                    Open workspace
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
