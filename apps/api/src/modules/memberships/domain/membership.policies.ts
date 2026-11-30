import type { InstitutionRole } from '@repo/api';

import { DomainValidationError } from '../../../shared/domain/domain-error';

export function normalizeMemberEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    throw new DomainValidationError('Member email is required');
  }
  return normalized;
}

export function assertCanChangeRole(
  currentRole: InstitutionRole,
  nextRole: InstitutionRole,
  managerCount: number,
): void {
  if (
    currentRole === 'MANAGER' &&
    nextRole !== 'MANAGER' &&
    managerCount <= 1
  ) {
    throw new DomainValidationError(
      'An institution must retain at least one MANAGER',
    );
  }
}

export function assertCanRemoveManager(
  currentRole: InstitutionRole,
  managerCount: number,
): void {
  if (currentRole === 'MANAGER' && managerCount <= 1) {
    throw new DomainValidationError(
      'Cannot remove the last MANAGER from an institution',
    );
  }
}
