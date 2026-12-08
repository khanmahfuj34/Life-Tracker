import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';

export function parseObjectId(value: string, fieldName = 'id'): Types.ObjectId {
  if (!Types.ObjectId.isValid(value)) {
    throw new BadRequestException(`Invalid ${fieldName}`);
  }
  return new Types.ObjectId(value);
}

export function serializeObjectId(value?: Types.ObjectId | string | null): string | null {
  if (!value) {
    return null;
  }
  return typeof value === 'string' ? value : value.toString();
}
