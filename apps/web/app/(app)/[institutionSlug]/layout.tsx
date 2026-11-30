import { Badge } from '@repo/ui/badge';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { AuthUserButton } from '../../../features/auth/components/auth-user-button';
import { WorkspaceNav } from '../../../features/dashboard/components/workspace-nav';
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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
      >
        Skip to main content
      </a>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={`/${institutionSlug}/dashboard`}
              className="flex items-center gap-2 rounded-md text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <BrandLogo size={28} />
              <span>Aion</span>
            </Link>
            <Badge variant="secondary">{institutionSlug}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <WorkspaceNav institutionSlug={institutionSlug} />
            <AuthUserButton />
          </div>
        </div>
      </header>
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
