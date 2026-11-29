import { eq, SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';

import { institutionMemberships } from '../database/schema';
import {
  DomainValidationError,
  EntityNotFoundError,
} from '../domain/domain-error';
import {
  andInstitutionScope,
  assertTenantOwnership,
  assertValidInstitutionId,
  filterByInstitutionScope,
  withInstitutionScope,
} from './tenant-scope';

const pgDialect = new PgDialect();

describe('tenant-scope helpers', () => {
  it('validates and normalizes institution IDs', () => {
    expect(assertValidInstitutionId('  inst-123  ')).toBe('inst-123');
    expect(() => assertValidInstitutionId('')).toThrow(DomainValidationError);
    expect(() => assertValidInstitutionId('   ')).toThrow(
      DomainValidationError,
    );
  });

  it('builds a parameterized SQL predicate for withInstitutionScope', () => {
    const predicate = withInstitutionScope(
      institutionMemberships.institutionId,
      'inst-alpha',
    );

    expect(predicate).toBeInstanceOf(SQL);
    const compiled = pgDialect.sqlToQuery(predicate);
    expect(compiled.sql).toContain(
      '"institution_memberships"."institution_id"',
    );
    expect(compiled.params).toEqual(['inst-alpha']);
  });

  it('combines additional predicates in andInstitutionScope and ignores undefined conditions', () => {
    const combined = andInstitutionScope(
      institutionMemberships.institutionId,
      'inst-alpha',
      eq(institutionMemberships.role, 'MANAGER'),
      undefined,
    );

    const compiled = pgDialect.sqlToQuery(combined);
    expect(compiled.sql).toContain(
      '"institution_memberships"."institution_id"',
    );
    expect(compiled.sql).toContain('"institution_memberships"."role"');
    expect(compiled.params).toEqual(['inst-alpha', 'MANAGER']);

    const single = andInstitutionScope(
      institutionMemberships.institutionId,
      'inst-alpha',
      undefined,
    );
    expect(pgDialect.sqlToQuery(single).params).toEqual(['inst-alpha']);
  });

  it('assertTenantOwnership returns matching-tenant record and masks cross-tenant or missing records identically', () => {
    const ownedRecord = { id: 'rec-1', institutionId: 'inst-alpha' };
    const foreignRecord = { id: 'rec-2', institutionId: 'inst-beta' };

    expect(assertTenantOwnership(ownedRecord, 'inst-alpha')).toBe(ownedRecord);

    let foreignError: unknown;
    try {
      assertTenantOwnership(foreignRecord, 'inst-alpha');
    } catch (error) {
      foreignError = error;
    }

    let missingError: unknown;
    try {
      assertTenantOwnership(null, 'inst-alpha');
    } catch (error) {
      missingError = error;
    }

    expect(foreignError).toBeInstanceOf(EntityNotFoundError);
    expect(missingError).toBeInstanceOf(EntityNotFoundError);
    expect((foreignError as Error).message).toBe('Resource not found');
    expect((missingError as Error).message).toBe('Resource not found');
  });

  it('filterByInstitutionScope excludes records from other institutions', () => {
    const records = [
      { id: '1', institutionId: 'inst-alpha' },
      { id: '2', institutionId: 'inst-beta' },
      { id: '3', institutionId: 'inst-alpha' },
    ];

    expect(filterByInstitutionScope(records, 'inst-alpha')).toEqual([
      { id: '1', institutionId: 'inst-alpha' },
      { id: '3', institutionId: 'inst-alpha' },
    ]);
  });
});
