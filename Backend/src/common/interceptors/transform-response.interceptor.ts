import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiSuccessResponse } from '../../shared';
import { RESPONSE_MESSAGE_KEY } from '../decorators/response-message.decorator';
import { serializeBigInts } from '../utils/money.util';

interface PaginatedPayload<T> {
  items: T;
  meta: unknown;
}

function isPaginatedPayload(value: unknown): value is PaginatedPayload<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'items' in value &&
    'meta' in value &&
    Object.keys(value).length === 2
  );
}

@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, ApiSuccessResponse<unknown, unknown>>
{
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessResponse<unknown, unknown>> {
    const customMessage = this.reflector.getAllAndOverride<string>(RESPONSE_MESSAGE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    return next.handle().pipe(
      map((raw) => {
        const sanitized = serializeBigInts(raw);

        if (isPaginatedPayload(sanitized)) {
          return {
            success: true as const,
            message: customMessage ?? 'Success',
            data: sanitized.items,
            meta: sanitized.meta ?? null,
          };
        }

        return {
          success: true as const,
          message: customMessage ?? 'Success',
          data: sanitized ?? null,
          meta: null,
        };
      }),
    );
  }
}
