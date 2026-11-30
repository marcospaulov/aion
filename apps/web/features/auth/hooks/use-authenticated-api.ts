'use client';

import { useMemo } from 'react';

import { createAuthenticatedApiClient } from '../../../shared/api/client';
import { useAuthSession } from '../components/auth-provider';

export function useAuthenticatedApi(institutionId?: string) {
  const { isConfigured, isLoaded, isSignedIn, getToken } = useAuthSession();

  const client = useMemo(
    () =>
      createAuthenticatedApiClient({
        getToken,
        institutionId,
      }),
    [getToken, institutionId],
  );

  return {
    isConfigured,
    isLoaded,
    isSignedIn,
    request: client.request,
  };
}
