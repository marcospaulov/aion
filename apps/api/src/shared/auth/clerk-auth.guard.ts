import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { UnauthorizedAccessError } from '../domain/domain-error';
import type { AuthenticatedRequest } from './auth.types';
import { ClerkTokenVerifier } from './clerk-token-verifier.service';
import { IS_PUBLIC_KEY } from './public.decorator';

function extractBearerToken(authorizationHeader?: string): string | null {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, ...rest] = authorizationHeader.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== 'bearer' || rest.length !== 1) {
    return null;
  }

  const token = rest[0]?.trim();
  return token ? token : null;
}

@Injectable()
export class ClerkAuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    private readonly verifier: ClerkTokenVerifier,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedAccessError(
        'Missing or malformed authorization header',
      );
    }

    request.authUser = await this.verifier.verifyBearerToken(token);
    return true;
  }
}
