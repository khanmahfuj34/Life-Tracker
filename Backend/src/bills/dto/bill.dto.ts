import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BillFrequency, BillStatus, POSITIVE_MINOR_UNITS_REGEX } from '../../shared';

export class CreateBillDto {
  @ApiProperty({ example: 'DESCO Electricity Bill' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title!: string;

  @ApiProperty({ example: '350000', description: 'Bill amount in integer poisha (> 0)' })
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX)
  amount!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  walletId?: string;

  @ApiProperty({ enum: BillFrequency, example: BillFrequency.MONTHLY })
  @IsEnum(BillFrequency)
  frequency!: BillFrequency;

  @ApiProperty({ example: '2026-12-15T00:00:00.000Z' })
  @IsDateString()
  dueDate!: string;

  @ApiPropertyOptional({ example: [3, 1, 0] })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  reminderDays?: number[];
}

export class UpdateBillDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX)
  amount?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  walletId?: string;

  @ApiPropertyOptional({ enum: BillFrequency })
  @IsOptional()
  @IsEnum(BillFrequency)
  frequency?: BillFrequency;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional({ enum: BillStatus })
  @IsOptional()
  @IsEnum(BillStatus)
  status?: BillStatus;
}

export class PayBillDto {
  @ApiProperty()
  @IsString()
  walletId!: string;

  @ApiPropertyOptional({ example: '2026-12-10T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  paidAt?: string;
}
