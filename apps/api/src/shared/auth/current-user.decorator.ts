import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { UnauthorizedAccessError } from '../domain/domain-error';
import type {
  AuthenticatedClerkUser,
  AuthenticatedRequest,
} from './auth.types';

/** Extracts the verified Clerk identity attached by ClerkAuthGuard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedClerkUser => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.authUser) {
      throw new UnauthorizedAccessError('Authentication is required');
    }

    return request.authUser;
  },
);
