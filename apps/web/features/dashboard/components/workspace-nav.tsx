'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import type { InstitutionRole } from '../../../shared/types';
import { useAuthenticatedApi } from '../../auth/hooks/use-authenticated-api';
import { resolveInstitutionMembership } from '../../institutions/api/institutions-api';

export function WorkspaceNav({ institutionSlug }: { institutionSlug: string }) {
  const pathname = usePathname();
  const { isLoaded, isSignedIn, request } = useAuthenticatedApi();
  const [role, setRole] = useState<InstitutionRole | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      return;
    }

    let cancelled = false;
    async function run() {
      try {
        const matched = await resolveInstitutionMembership(
          request,
          institutionSlug,
        );
        if (!cancelled) {
          setRole(matched?.role ?? null);
        }
      } catch {
        if (!cancelled) {
          setRole(null);
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [institutionSlug, isLoaded, isSignedIn, request]);

  const showStaffLinks = role === 'MANAGER' || role === 'TEACHER';

  const links = [
    { href: `/${institutionSlug}/dashboard`, label: 'Dashboard' },
    ...(showStaffLinks
      ? [{ href: `/${institutionSlug}/courses`, label: 'Courses' }]
      : []),
    { href: `/${institutionSlug}/classes`, label: 'Classes' },
    ...(showStaffLinks
      ? [{ href: `/${institutionSlug}/members`, label: 'Members' }]
      : []),
    { href: '/institutions', label: 'Institutions' },
  ];

  return (
    <nav
      aria-label="Workspace navigation"
      className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground"
    >
      {links.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== '/institutions' &&
            pathname?.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={
              active
                ? 'rounded-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
                : 'rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
