'use client';

import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent } from '@repo/ui/card';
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
import { Trash2, UserPlus, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../../../shared/components';
import {
  INSTITUTION_ROLES,
  type InstitutionMemberItem,
  type InstitutionRole,
  type UserMembershipSummary,
} from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { fetchCurrentUserProfile } from '../../institutions/api/institutions-api';
import {
  addMembership,
  fetchMemberships,
  removeMembership,
  updateMembershipRole,
} from '../api/memberships-api';

const ROLE_BADGE_VARIANT: Record<
  InstitutionRole,
  'default' | 'secondary' | 'outline'
> = {
  MANAGER: 'default',
  TEACHER: 'secondary',
  STUDENT: 'outline',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function MembersManager({
  institutionSlug,
}: {
  institutionSlug: string;
}) {
  const { isLoaded, request } = useAuthenticatedApi();
  const [activeMembership, setActiveMembership] =
    useState<UserMembershipSummary | null>(null);
  const [members, setMembers] = useState<InstitutionMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<InstitutionRole>('TEACHER');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [pendingDelete, setPendingDelete] =
    useState<InstitutionMemberItem | null>(null);
  const [deleting, setDeleting] = useState(false);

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

        setActiveMembership(matched);
        if (!matched) {
          setMembers([]);
          setError(null);
          return;
        }

        const items = await fetchMemberships(request, matched.institutionId);
        if (!cancelled) {
          setMembers(items);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load institution members',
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
    setActionError(null);
    setReloadKey((prev) => prev + 1);
  }

  async function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeMembership) {
      return;
    }

    setFormError(null);
    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await addMembership(
        request,
        activeMembership.institutionId,
        {
          email: trimmedEmail,
          ...(trimmedName ? { fullName: trimmedName } : {}),
          role,
        },
      );
      setMembers((prev) => [...prev, created]);
      setEmail('');
      setFullName('');
      setRole('TEACHER');
      setAddOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not add member');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(
    member: InstitutionMemberItem,
    nextRole: InstitutionRole,
  ) {
    if (!activeMembership || member.role === nextRole) {
      return;
    }

    setActionError(null);
    try {
      const updated = await updateMembershipRole(
        request,
        activeMembership.institutionId,
        member.id,
        { role: nextRole },
      );
      setMembers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update member role',
      );
    }
  }

  async function handleConfirmRemove() {
    if (!activeMembership || !pendingDelete) {
      return;
    }

    setDeleting(true);
    setActionError(null);
    try {
      await removeMembership(
        request,
        activeMembership.institutionId,
        pendingDelete.id,
      );
      setMembers((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to remove member',
      );
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const isManager = activeMembership?.role === 'MANAGER';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        description={
          activeMembership
            ? `Manage roles and access for ${activeMembership.institutionName}.`
            : `Members for ${institutionSlug}.`
        }
        badge={
          activeMembership ? (
            <Badge variant={ROLE_BADGE_VARIANT[activeMembership.role]}>
              {activeMembership.role}
            </Badge>
          ) : undefined
        }
        actions={
          isManager ? (
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button>
                  <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Add member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add institution member</DialogTitle>
                  <DialogDescription>
                    Assign an existing or invited user to this institution with
                    a specific role.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={(e) => void handleAddMember(e)}
                  className="space-y-4"
                  noValidate
                >
                  <div className="space-y-2">
                    <Label htmlFor="member-email">Email address</Label>
                    <Input
                      id="member-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="teacher@alpha.edu"
                      aria-invalid={formError ? 'true' : undefined}
                      aria-describedby={
                        formError ? 'member-form-error' : undefined
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="member-full-name">
                      Full name (optional)
                    </Label>
                    <Input
                      id="member-full-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Arthur Teacher"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="member-role">Role</Label>
                    <select
                      id="member-role"
                      value={role}
                      onChange={(e) =>
                        setRole(e.target.value as InstitutionRole)
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {INSTITUTION_ROLES.map((itemRole) => (
                        <option key={itemRole} value={itemRole}>
                          {itemRole}
                        </option>
                      ))}
                    </select>
                  </div>
                  {formError ? (
                    <p
                      id="member-form-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {formError}
                    </p>
                  ) : null}
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setAddOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? 'Adding...' : 'Save member'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          ) : undefined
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

      {loading ? <LoadingState label="Loading members..." /> : null}

      {!loading && error ? (
        <ErrorState
          title="Unable to load members"
          message={error}
          onRetry={triggerReload}
        />
      ) : null}

      {!loading && !error && !activeMembership ? (
        <ErrorState
          title="Institution access not found"
          message="You do not hold a membership in this institution."
        />
      ) : null}

      {!loading && !error && activeMembership && members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          title="No members yet"
          description="Add teachers and students to start organizing your institution."
        />
      ) : null}

      {!loading && !error && activeMembership && members.length > 0 ? (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-foreground">
                      {member.fullName}
                    </p>
                    <Badge variant={ROLE_BADGE_VARIANT[member.role]}>
                      {member.role}
                    </Badge>
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {member.email}
                  </p>
                </div>

                {isManager ? (
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${member.fullName}`}
                      value={member.role}
                      onChange={(e) =>
                        void handleRoleChange(
                          member,
                          e.target.value as InstitutionRole,
                        )
                      }
                      className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {INSTITUTION_ROLES.map((itemRole) => (
                        <option key={itemRole} value={itemRole}>
                          {itemRole}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Remove ${member.fullName}`}
                      onClick={() => setPendingDelete(member)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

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
            <DialogTitle>Remove member</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `Remove ${pendingDelete.fullName} (${pendingDelete.email}) from this institution? They will immediately lose access to tenant resources.`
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
              onClick={() => void handleConfirmRemove()}
            >
              {deleting ? 'Removing...' : 'Confirm removal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
