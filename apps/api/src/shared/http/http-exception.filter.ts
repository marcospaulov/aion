import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorResponse } from '@repo/api';
import type { Request, Response } from 'express';

import { DomainError, type DomainErrorCode } from '../domain/domain-error';

const DOMAIN_ERROR_STATUS_MAP: Record<
  DomainErrorCode,
  { status: number; error: string }
> = {
  VALIDATION_ERROR: { status: HttpStatus.BAD_REQUEST, error: 'Bad Request' },
  UNAUTHORIZED: { status: HttpStatus.UNAUTHORIZED, error: 'Unauthorized' },
  FORBIDDEN: { status: HttpStatus.FORBIDDEN, error: 'Forbidden' },
  NOT_FOUND: { status: HttpStatus.NOT_FOUND, error: 'Not Found' },
  CONFLICT: { status: HttpStatus.CONFLICT, error: 'Conflict' },
};

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const timestamp = new Date().toISOString();
    const path = request.url;

    if (exception instanceof DomainError) {
      const mapping = DOMAIN_ERROR_STATUS_MAP[exception.code];
      const payload: ApiErrorResponse = {
        statusCode: mapping.status,
        error: mapping.error,
        message: exception.message,
        code: exception.code,
        path,
        timestamp,
      };
      response.status(mapping.status).json(payload);
      return;
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const rawResponse = exception.getResponse();

      let message: string | string[] = exception.message;
      let error = HttpStatus[statusCode] ?? 'Error';
      let code: string | undefined;

      if (typeof rawResponse === 'string') {
        message = rawResponse;
      } else if (typeof rawResponse === 'object' && rawResponse !== null) {
        const record = rawResponse as Record<string, unknown>;
        if (
          typeof record.message === 'string' ||
          Array.isArray(record.message)
        ) {
          message = record.message as string | string[];
        }
        if (typeof record.error === 'string') {
          error = record.error;
        }
        if (typeof record.code === 'string') {
          code = record.code;
        }
      }

      const payload: ApiErrorResponse = {
        statusCode,
        error,
        message,
        ...(code ? { code } : {}),
        path,
        timestamp,
      };
      response.status(statusCode).json(payload);
      return;
    }

    if (process.env.NODE_ENV !== 'test') {
      const errorMessage =
        exception instanceof Error ? exception.message : String(exception);
      const cause =
        exception instanceof Error && exception.cause instanceof Error
          ? ` | cause: ${exception.cause.message}`
          : '';
      this.logger.error(
        `Unhandled ${request.method ?? 'HTTP'} ${path}: ${errorMessage}${cause}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const payload: ApiErrorResponse = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Internal server error',
      path,
      timestamp,
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(payload);
  }
}
