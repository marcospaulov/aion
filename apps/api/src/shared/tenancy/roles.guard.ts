import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { InstitutionRole } from '@repo/api';

import type { AuthenticatedRequest } from '../auth/auth.types';
import { ForbiddenAccessError } from '../domain/domain-error';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<
      InstitutionRole[] | undefined
    >(ROLES_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const tenantContext = request.tenantContext;
    if (!tenantContext || !requiredRoles.includes(tenantContext.role)) {
      throw new ForbiddenAccessError('Insufficient permissions');
    }

    return true;
  }
}
