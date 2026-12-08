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
import { DebtStatus, DebtType, MINOR_UNITS_REGEX, POSITIVE_MINOR_UNITS_REGEX } from '../../shared';

export class CreateDebtDto {
  @ApiProperty({ enum: DebtType })
  @IsEnum(DebtType)
  type!: DebtType;

  @ApiProperty({ example: 'Rafiq Hasan' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  personName!: string;

  @ApiPropertyOptional({ example: '+8801700000000' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  contact?: string;

  @ApiProperty({ example: '500000', description: 'Principal amount in integer poisha (> 0)' })
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX)
  principalAmount!: string;

  @ApiPropertyOptional({ example: '2027-01-15T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: 'Optional walletId to adjust balance on initial principal receipt/disbursement' })
  @IsOptional()
  @IsString()
  walletId?: string;
}

export class UpdateDebtDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  personName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  contact?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional({ enum: DebtStatus })
  @IsOptional()
  @IsEnum(DebtStatus)
  status?: DebtStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class RecordDebtRepaymentDto {
  @ApiProperty({ example: '100000', description: 'Principal repaid in integer poisha (> 0)' })
  @IsString()
  @Matches(POSITIVE_MINOR_UNITS_REGEX)
  principalPaid!: string;

  @ApiPropertyOptional({ example: '0', description: 'Interest or fee paid in integer poisha (>= 0)' })
  @IsOptional()
  @IsString()
  @Matches(MINOR_UNITS_REGEX)
  interestPaid?: string;

  @ApiProperty()
  @IsString()
  walletId!: string;

  @ApiPropertyOptional({ example: '2026-12-08T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  repaymentDate?: string;
}
