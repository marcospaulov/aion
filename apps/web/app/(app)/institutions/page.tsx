import Link from 'next/link';

import { AuthUserButton } from '../../../features/auth/components/auth-user-button';
import { InstitutionSwitcher } from '../../../features/institutions/components/institution-switcher';
import { BrandLogo } from '../../../shared/components/brand-logo';

export default function InstitutionsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/institutions"
            className="flex items-center gap-2 rounded-md text-sm font-semibold text-foreground"
          >
            <BrandLogo size={28} />
            <span>Aion</span>
          </Link>
          <AuthUserButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <InstitutionSwitcher />
      </main>
    </div>
  );
}
