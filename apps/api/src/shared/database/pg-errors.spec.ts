import { DrizzleQueryError } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { isPgUniqueViolation } from './pg-errors';

describe('isPgUniqueViolation', () => {
  it('matches direct PostgreSQL 23505 errors', () => {
    expect(isPgUniqueViolation({ code: '23505' })).toBe(true);
    expect(
      isPgUniqueViolation(Object.assign(new Error('dup'), { code: '23505' })),
    ).toBe(true);
  });

  it('matches DrizzleQueryError wrapping a PostgreSQL 23505 cause', () => {
    const pgError = Object.assign(new Error('duplicate key value'), {
      code: '23505',
    });
    const drizzleError = new DrizzleQueryError('insert into ...', [], pgError);
    expect(isPgUniqueViolation(drizzleError)).toBe(true);
    expect(isPgUniqueViolation({ cause: { cause: { code: '23505' } } })).toBe(
      true,
    );
  });

  it('returns false for unrelated or non-object errors', () => {
    expect(isPgUniqueViolation(null)).toBe(false);
    expect(isPgUniqueViolation('23505')).toBe(false);
    expect(isPgUniqueViolation({ code: '23503' })).toBe(false);
    expect(isPgUniqueViolation(new Error('connection refused'))).toBe(false);
  });
});
