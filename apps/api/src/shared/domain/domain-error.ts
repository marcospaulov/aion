export type DomainErrorCode =
  'VALIDATION_ERROR' | 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT' | 'UNAUTHORIZED';

export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class DomainValidationError extends DomainError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message);
  }
}

export class UnauthorizedAccessError extends DomainError {
  constructor(message = 'Authentication is required') {
    super('UNAUTHORIZED', message);
  }
}

export class ForbiddenAccessError extends DomainError {
  constructor(message = 'Access denied') {
    super('FORBIDDEN', message);
  }
}

export class EntityNotFoundError extends DomainError {
  constructor(message = 'Resource not found') {
    super('NOT_FOUND', message);
  }
}

export class ConflictError extends DomainError {
  constructor(message = 'Resource conflict') {
    super('CONFLICT', message);
  }
}

export const ValidationError = DomainValidationError;
export const UnauthorizedError = UnauthorizedAccessError;
export const ForbiddenError = ForbiddenAccessError;
export const NotFoundError = EntityNotFoundError;
