'use client';

import { ClerkProvider, useAuth } from '@clerk/nextjs';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { isClerkConfigured } from '../lib/clerk-config';

export interface AuthSessionValue {
  isConfigured: boolean;
  isLoaded: boolean;
  isSignedIn: boolean;
  getToken: () => Promise<string | null>;
}

const DEFAULT_AUTH_SESSION: AuthSessionValue = {
  isConfigured: false,
  isLoaded: true,
  isSignedIn: false,
  getToken: async () => null,
};

export const AuthSessionContext =
  createContext<AuthSessionValue>(DEFAULT_AUTH_SESSION);

function ClerkSessionBridge({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const value = useMemo<AuthSessionValue>(
    () => ({
      isConfigured: true,
      isLoaded,
      isSignedIn: Boolean(isSignedIn),
      getToken: () => getToken(),
    }),
    [isLoaded, isSignedIn, getToken],
  );

  return (
    <AuthSessionContext.Provider value={value}>
      {children}
    </AuthSessionContext.Provider>
  );
}

export function AionAuthProvider({ children }: { children: ReactNode }) {
  if (!isClerkConfigured()) {
    return (
      <AuthSessionContext.Provider value={DEFAULT_AUTH_SESSION}>
        {children}
      </AuthSessionContext.Provider>
    );
  }

  return (
    <ClerkProvider>
      <ClerkSessionBridge>{children}</ClerkSessionBridge>
    </ClerkProvider>
  );
}

export function useAuthSession(): AuthSessionValue {
  return useContext(AuthSessionContext);
}
