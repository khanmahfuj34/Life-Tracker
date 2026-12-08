import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiErrorResponse, ApiFieldError } from '../../shared';

interface ExceptionBody {
  message?: string | string[];
  errors?: ApiFieldError[];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: ApiFieldError[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const body = exceptionResponse as ExceptionBody;
        if (Array.isArray(body.errors)) {
          errors = body.errors;
        }
        if (Array.isArray(body.message)) {
          message = body.message[0] ?? 'Validation failed';
          if (errors.length === 0) {
            errors = body.message.map((msg) => ({ field: 'general', message: msg }));
          }
        } else if (typeof body.message === 'string') {
          message = body.message;
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(`Unhandled exception: ${exception.message}`, exception.stack);
    } else {
      this.logger.error('Unhandled unknown exception');
    }

    const payload: ApiErrorResponse = {
      success: false,
      message,
      errors,
    };

    response.status(status).json(payload);
  }
}
