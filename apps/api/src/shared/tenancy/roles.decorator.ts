import { SetMetadata } from '@nestjs/common';
import type { InstitutionRole } from '@repo/api';

export const ROLES_KEY = 'roles';

/** Declares the institution roles authorized to invoke a controller or route. */
export const Roles = (...roles: InstitutionRole[]) =>
  SetMetadata(ROLES_KEY, roles);
