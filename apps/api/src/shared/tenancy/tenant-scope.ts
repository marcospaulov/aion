import { and, eq, type SQL } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

import {
  DomainValidationError,
  EntityNotFoundError,
} from '../domain/domain-error';

/** Validates that a tenant institution ID is a non-empty string. */
export function assertValidInstitutionId(institutionId: string): string {
  const normalized = institutionId.trim();
  if (!normalized) {
    throw new DomainValidationError(
      'Institution ID is required for tenant-scoped queries',
    );
  }

  return normalized;
}

/** Builds a Drizzle equality predicate scoping a table column to an institution. */
export function withInstitutionScope<TColumn extends PgColumn>(
  column: TColumn,
  institutionId: string,
): SQL {
  const validInstitutionId = assertValidInstitutionId(institutionId);
  return eq(column, validInstitutionId);
}

/** Combines an institution-scope predicate with optional additional SQL filters. */
export function andInstitutionScope<TColumn extends PgColumn>(
  column: TColumn,
  institutionId: string,
  ...conditions: Array<SQL | undefined>
): SQL {
  const scope = withInstitutionScope(column, institutionId);
  const definedConditions = conditions.filter(
    (condition): condition is SQL => condition !== undefined,
  );

  if (definedConditions.length === 0) {
    return scope;
  }

  return and(scope, ...definedConditions) ?? scope;
}

/**
 * Verifies a fetched record belongs to the active institution.
 * Throws a generic EntityNotFoundError on mismatch so cross-tenant existence is never leaked.
 */
export function assertTenantOwnership<T extends { institutionId: string }>(
  record: T | null | undefined,
  institutionId: string,
): T {
  const validInstitutionId = assertValidInstitutionId(institutionId);
  if (!record || record.institutionId !== validInstitutionId) {
    throw new EntityNotFoundError('Resource not found');
  }

  return record;
}

/** Filters an in-memory collection to records owned by the active institution. */
export function filterByInstitutionScope<T extends { institutionId: string }>(
  records: readonly T[],
  institutionId: string,
): T[] {
  const validInstitutionId = assertValidInstitutionId(institutionId);
  return records.filter(
    (record) => record.institutionId === validInstitutionId,
  );
}
