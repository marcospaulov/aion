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
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

import { ErrorState, LoadingState } from '../../../shared/components';
import type {
  InstitutionSummary,
  UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import {
  fetchCurrentInstitution,
  fetchCurrentUserProfile,
  updateCurrentInstitution,
} from '../api/institutions-api';

export function InstitutionSettingsCard({
  institutionSlug,
}: {
  institutionSlug: string;
}) {
  const { isLoaded, request } = useAuthenticatedApi();
  const [membership, setMembership] = useState<UserMembershipSummary | null>(
    null,
  );
  const [institution, setInstitution] = useState<InstitutionSummary | null>(
    null,
  );
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    let cancelled = false;
    async function run() {
      try {
        const profile = await fetchCurrentUserProfile(request);
        const matched =
          profile.memberships.find(
            (item) => item.institutionSlug === institutionSlug,
          ) ?? null;

        if (cancelled) {
          return;
        }

        setMembership(matched);
        if (!matched) {
          setInstitution(null);
          setError(null);
          return;
        }

        const current = await fetchCurrentInstitution(
          request,
          matched.institutionId,
        );
        if (!cancelled) {
          setInstitution(current);
          setName(current.name);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load institution details',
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

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!membership) {
      return;
    }

    setFeedback(null);
    setSaveError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setSaveError('Institution name is required.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateCurrentInstitution(
        request,
        membership.institutionId,
        { name: trimmed },
      );
      setInstitution(updated);
      setName(updated.name);
      setFeedback('Institution settings updated.');
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Failed to update institution settings',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading institution workspace..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load institution"
        message={error}
        onRetry={triggerReload}
      />
    );
  }

  if (!membership || !institution) {
    return (
      <ErrorState
        title="Institution access not found"
        message="You do not have an active membership for this institution."
      />
    );
  }

  const isManager = membership.role === 'MANAGER';

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>{institution.name}</CardTitle>
            <CardDescription>Slug: /{institution.slug}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={isManager ? 'default' : 'secondary'}>
              {membership.role}
            </Badge>
            <Button asChild variant="outline" size="sm">
              <Link href={`/${institutionSlug}/members`}>
                <Users className="mr-2 h-4 w-4" aria-hidden="true" />
                Members
              </Link>
            </Button>
          </div>
        </div>
      </CardHeader>
      {isManager ? (
        <CardContent>
          <form
            onSubmit={(e) => void handleSave(e)}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            noValidate
          >
            <div className="flex-1 space-y-2">
              <Label htmlFor="settings-institution-name">
                Institution name
              </Label>
              <Input
                id="settings-institution-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save settings'}
            </Button>
          </form>
          {saveError ? (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {saveError}
            </p>
          ) : null}
          {feedback ? (
            <p className="mt-2 text-sm text-muted-foreground">{feedback}</p>
          ) : null}
        </CardContent>
      ) : null}
    </Card>
  );
}
