import { BadRequestException, ValidationError } from '@nestjs/common';
import { ApiFieldError } from '../../shared';

function flattenErrors(errors: ValidationError[], parentPath = ''): ApiFieldError[] {
  const result: ApiFieldError[] = [];

  for (const error of errors) {
    const fieldPath = parentPath ? `${parentPath}.${error.property}` : error.property;

    if (error.constraints) {
      for (const message of Object.values(error.constraints)) {
        result.push({ field: fieldPath, message });
      }
    }

    if (error.children && error.children.length > 0) {
      result.push(...flattenErrors(error.children, fieldPath));
    }
  }

  return result;
}

export function validationExceptionFactory(errors: ValidationError[]): BadRequestException {
  return new BadRequestException({
    message: 'Validation failed',
    errors: flattenErrors(errors),
  });
}
