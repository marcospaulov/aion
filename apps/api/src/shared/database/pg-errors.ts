function readPgErrorCode(error: unknown, maxDepth = 5): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < maxDepth; depth += 1) {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }

    if ('code' in current && typeof current.code === 'string') {
      return current.code;
    }

    if ('cause' in current) {
      current = current.cause;
    } else {
      return undefined;
    }
  }

  return undefined;
}

/** Returns true when an error (or its Drizzle `cause`) is a PostgreSQL unique-constraint violation (`23505`). */
export function isPgUniqueViolation(error: unknown): boolean {
  return readPgErrorCode(error) === '23505';
}
