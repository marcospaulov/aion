import { Badge } from '@repo/ui/badge';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { AuthUserButton } from '../../../features/auth/components/auth-user-button';
import { BrandLogo } from '../../../shared/components/brand-logo';

export default async function InstitutionLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ institutionSlug: string }>;
}) {
  const { institutionSlug } = await params;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={`/${institutionSlug}/dashboard`}
              className="flex items-center gap-2 rounded-md text-sm font-semibold text-foreground"
            >
              <BrandLogo size={28} />
              <span>Aion</span>
            </Link>
            <Badge variant="secondary">{institutionSlug}</Badge>
          </div>
          <div className="flex items-center gap-4">
            <nav
              aria-label="Workspace navigation"
              className="flex items-center gap-4 text-sm text-muted-foreground"
            >
              <Link
                href={`/${institutionSlug}/dashboard`}
                className="rounded-sm hover:text-foreground"
              >
                Dashboard
              </Link>
              <Link
                href={`/${institutionSlug}/members`}
                className="rounded-sm hover:text-foreground"
              >
                Members
              </Link>
              <Link
                href="/institutions"
                className="rounded-sm hover:text-foreground"
              >
                Institutions
              </Link>
            </nav>
            <AuthUserButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
