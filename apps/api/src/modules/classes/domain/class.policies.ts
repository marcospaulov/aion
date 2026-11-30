import type { InstitutionRole } from '@repo/api';

import {
  DomainValidationError,
  ForbiddenAccessError,
} from '../../../shared/domain/domain-error';
import type { MembershipWithUser } from '../../memberships/domain/membership.entity';

export function normalizeRequiredText(
  value: string,
  fieldLabel: string,
): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new DomainValidationError(`${fieldLabel} is required`);
  }
  return trimmed;
}

export function normalizeOptionalText(
  value: string | null | undefined,
): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function assertCanAccessClass(
  role: InstitutionRole,
  isAssignedTeacher: boolean,
  isEnrolledStudent: boolean,
): void {
  if (role === 'MANAGER') {
    return;
  }
  if (role === 'TEACHER' && isAssignedTeacher) {
    return;
  }
  if (role === 'STUDENT' && isEnrolledStudent) {
    return;
  }

  throw new ForbiddenAccessError('Access denied');
}

export function assertCanManageClassEnrollments(
  role: InstitutionRole,
  isAssignedTeacher: boolean,
): void {
  if (role === 'MANAGER') {
    return;
  }
  if (role === 'TEACHER' && isAssignedTeacher) {
    return;
  }

  throw new ForbiddenAccessError('Insufficient permissions');
}

export function assertMembershipMatchesExpectedRole(
  membership: MembershipWithUser | null,
  expectedRole: 'TEACHER' | 'STUDENT',
): void {
  if (!membership || membership.role !== expectedRole) {
    throw new DomainValidationError(
      `Target user must be an active ${expectedRole} in this institution`,
    );
  }
}
