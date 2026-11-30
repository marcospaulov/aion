'use client';

import { UserButton } from '@clerk/nextjs';

import { useAuthSession } from './auth-provider';

export function AuthUserButton() {
  const { isConfigured, isLoaded, isSignedIn } = useAuthSession();

  if (!isConfigured || !isLoaded || !isSignedIn) {
    return null;
  }

  return <UserButton />;
}
