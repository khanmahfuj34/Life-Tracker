import {
  IsArray,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { POSITIVE_MINOR_UNITS_REGEX, TransactionType } from '../../shared';

export class CreateTransactionDto {
  @ApiProperty({ enum: [TransactionType.INCOME, TransactionType.EXPENSE] })
  @IsIn([TransactionType.INCOME, TransactionType.EXPENSE])
  type!: TransactionType.INCOME | TransactionType.EXPENSE;

  @ApiProperty({ example: '15000', description: 'Amount in integer poisha (> 0)' })
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX, {
    message: 'amount must be a positive integer poisha string',
  })
  amount!: string;

  @ApiPropertyOptional({
    description: 'Optional wallet ID; uses or auto-creates default Cash wallet when omitted',
  })
  @IsOptional()
  @IsString()
  walletId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({ example: 'Grocery Shopping' })
  @IsString()
  @MinLength(1)
  @MaxLength(240)
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @ApiProperty({ example: '2026-12-08T10:00:00.000Z' })
  @IsDateString()
  transactionDate!: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ description: 'Optional client UUID for idempotent creation' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  clientMutationId?: string;
}

export class CreateTransferDto {
  @ApiProperty()
  @IsString()
  fromWalletId!: string;

  @ApiProperty()
  @IsString()
  toWalletId!: string;

  @ApiProperty({ example: '100000', description: 'Amount in integer poisha (> 0)' })
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX, {
    message: 'amount must be a positive integer poisha string',
  })
  amount!: string;

  @ApiProperty({ example: 'Transfer to Savings' })
  @IsString()
  @MinLength(1)
  @MaxLength(240)
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @ApiProperty({ example: '2026-12-08T10:00:00.000Z' })
  @IsDateString()
  transactionDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  clientMutationId?: string;
}

export class UpdateTransactionDto {
  @ApiPropertyOptional({ example: '20000' })
  @IsOptional()
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX, {
    message: 'amount must be a positive integer poisha string',
  })
  amount?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  walletId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(240)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  transactionDate?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class ListTransactionsQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ enum: TransactionType })
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  walletId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  includeVoided?: string;
}
