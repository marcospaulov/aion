import { Controller, Get } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';

import { UnauthorizedAccessError } from '../domain/domain-error';
import type { AuthenticatedRequest } from './auth.types';
import { ClerkAuthGuard } from './clerk-auth.guard';
import type { ClerkTokenVerifier } from './clerk-token-verifier.service';
import { Public } from './public.decorator';

class TestController {
  @Public()
  publicRoute() {}

  protectedRoute() {}
}

function createContext(
  handlerName: 'publicRoute' | 'protectedRoute',
  authorization?: string,
) {
  const request = {
    headers: authorization ? { authorization } : {},
  } as AuthenticatedRequest;

  const handler = TestController.prototype[handlerName];
  const context = {
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  };

  return { context: context as never, request };
}

describe('ClerkAuthGuard', () => {
  const reflector = new Reflector();

  it('allows @Public routes without authorization header', async () => {
    const verifyBearerToken = vi.fn();
    const guard = new ClerkAuthGuard(reflector, {
      verifyBearerToken,
    } as unknown as ClerkTokenVerifier);

    const { context } = createContext('publicRoute');
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(verifyBearerToken).not.toHaveBeenCalled();
  });

  it('rejects missing or malformed authorization headers', async () => {
    const verifyBearerToken = vi.fn();
    const guard = new ClerkAuthGuard(reflector, {
      verifyBearerToken,
    } as unknown as ClerkTokenVerifier);

    for (const header of [undefined, '', 'Basic abc', 'Bearer', 'Bearer a b']) {
      const { context } = createContext('protectedRoute', header);
      await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
        UnauthorizedAccessError,
      );
    }
    expect(verifyBearerToken).not.toHaveBeenCalled();
  });

  it('rejects invalid tokens from verifier', async () => {
    const verifyBearerToken = vi
      .fn()
      .mockRejectedValueOnce(new UnauthorizedAccessError('Invalid token'));
    const guard = new ClerkAuthGuard(reflector, {
      verifyBearerToken,
    } as unknown as ClerkTokenVerifier);

    const { context } = createContext('protectedRoute', 'Bearer invalid-jwt');
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedAccessError,
    );
  });

  it('attaches verified authUser for valid bearer token', async () => {
    const verifiedUser = {
      clerkUserId: 'user_123',
      email: 'alice@aion.edu',
      fullName: 'Alice Teacher',
    };
    const verifyBearerToken = vi.fn().mockResolvedValueOnce(verifiedUser);
    const guard = new ClerkAuthGuard(reflector, {
      verifyBearerToken,
    } as unknown as ClerkTokenVerifier);

    const { context, request } = createContext(
      'protectedRoute',
      'Bearer valid-jwt',
    );
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(verifyBearerToken).toHaveBeenCalledWith('valid-jwt');
    expect(request.authUser).toEqual(verifiedUser);
  });
});
