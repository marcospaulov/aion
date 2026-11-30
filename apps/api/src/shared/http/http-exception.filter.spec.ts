import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import {
  ConflictError,
  EntityNotFoundError,
  ForbiddenAccessError,
  ForbiddenError,
  NotFoundError,
} from '../domain/domain-error';
import { GlobalHttpExceptionFilter } from './http-exception.filter';

function createMockHost(url = '/test') {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url }),
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('GlobalHttpExceptionFilter', () => {
  const filter = new GlobalHttpExceptionFilter();

  it('maps DomainError subclasses to HTTP status codes', () => {
    const { host, status, json } = createMockHost('/courses/123');
    filter.catch(new EntityNotFoundError('Course not found'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        error: 'Not Found',
        message: 'Course not found',
        code: 'NOT_FOUND',
        path: '/courses/123',
      }),
    );

    const forbidden = createMockHost('/institutions/1');
    filter.catch(new ForbiddenAccessError('Forbidden'), forbidden.host);
    expect(forbidden.status).toHaveBeenCalledWith(403);

    const conflict = createMockHost('/members');
    filter.catch(new ConflictError('Already exists'), conflict.host);
    expect(conflict.status).toHaveBeenCalledWith(409);

    const aliasNotFound = createMockHost('/courses/other-tenant');
    filter.catch(new NotFoundError('Resource not found'), aliasNotFound.host);
    expect(aliasNotFound.status).toHaveBeenCalledWith(404);

    const aliasForbidden = createMockHost('/institutions/2');
    filter.catch(new ForbiddenError('Forbidden'), aliasForbidden.host);
    expect(aliasForbidden.status).toHaveBeenCalledWith(403);
  });

  it('formats Nest HttpException responses cleanly', () => {
    const { host, status, json } = createMockHost('/items');
    filter.catch(new BadRequestException(['field must not be empty']), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        message: ['field must not be empty'],
        path: '/items',
      }),
    );
  });

  it('masks unexpected errors without leaking stack traces', () => {
    const { host, status, json } = createMockHost('/crash');
    filter.catch(new Error('sensitive database connection string'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Internal server error',
        path: '/crash',
      }),
    );
    const payload = json.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload.stack).toBeUndefined();
  });
});
