import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { POSITIVE_MINOR_UNITS_REGEX, SavingsGoalStatus } from '../../shared';

export class CreateSavingsGoalDto {
  @ApiProperty({ example: 'Emergency Fund' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ example: '5000000', description: 'Target amount in integer poisha (> 0)' })
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX)
  targetAmount!: string;

  @ApiPropertyOptional({ example: '2027-06-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  targetDate?: string;
}

export class UpdateSavingsGoalDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX)
  targetAmount?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  targetDate?: string;

  @ApiPropertyOptional({ enum: SavingsGoalStatus })
  @IsOptional()
  @IsEnum(SavingsGoalStatus)
  status?: SavingsGoalStatus;
}

export class SavingsMovementDto {
  @ApiProperty({ example: '250000' })
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX)
  amount!: string;

  @ApiProperty()
  @IsString()
  sourceWalletId!: string;

  @ApiProperty()
  @IsString()
  destinationWalletId!: string;

  @ApiPropertyOptional({ example: '2026-12-08T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  date?: string;
}
