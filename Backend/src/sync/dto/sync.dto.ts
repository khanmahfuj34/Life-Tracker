import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SyncEntityType, SyncOperationType } from '../../shared';

export class SyncOperationItemDto {
  @ApiProperty()
  @IsString()
  clientMutationId!: string;

  @ApiProperty({ enum: SyncEntityType })
  @IsEnum(SyncEntityType)
  entityType!: SyncEntityType;

  @ApiProperty({ enum: SyncOperationType })
  @IsEnum(SyncOperationType)
  operation!: SyncOperationType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  expectedVersion?: number;

  @ApiProperty()
  @IsObject()
  payload!: Record<string, unknown>;

  @ApiProperty()
  @IsDateString()
  createdAt!: string;
}

export class SyncPushDto {
  @ApiProperty()
  @IsString()
  deviceId!: string;

  @ApiProperty({ type: [SyncOperationItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncOperationItemDto)
  operations!: SyncOperationItemDto[];
}
