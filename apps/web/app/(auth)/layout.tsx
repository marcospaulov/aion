import Link from 'next/link';
import type { ReactNode } from 'react';

import { BrandLogo } from '../../shared/components/brand-logo';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4 py-12">
      <Link
        href="/"
        className="mb-6 flex items-center gap-2 rounded-md px-2 py-1 text-lg font-semibold tracking-tight text-foreground"
      >
        <BrandLogo size={32} />
        <span>Aion</span>
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
