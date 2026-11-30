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
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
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
          <div className="flex flex-wrap items-center gap-4">
            <WorkspaceNav institutionSlug={institutionSlug} />
            <AuthUserButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
