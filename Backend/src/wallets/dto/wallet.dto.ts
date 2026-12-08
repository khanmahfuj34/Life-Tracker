import { IsBoolean, IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MINOR_UNITS_REGEX, WalletType } from '../../shared';

export class CreateWalletDto {
  @ApiProperty({ example: 'bKash Personal' })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  @ApiProperty({ enum: WalletType, example: WalletType.MOBILE_BANKING })
  @IsEnum(WalletType)
  type!: WalletType;

  @ApiPropertyOptional({
    example: '1000000',
    description: 'Opening balance in BDT integer poisha string (default "0")',
  })
  @IsOptional()
  @IsString()
  @Matches(MINOR_UNITS_REGEX, {
    message: 'openingBalance must be an integer poisha string',
  })
  openingBalance?: string;

  @ApiPropertyOptional({ example: '#e11d48' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  color?: string;

  @ApiPropertyOptional({ example: 'smartphone' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  icon?: string;
}

export class UpdateWalletDto {
  @ApiPropertyOptional({ example: 'bKash Merchant' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({ enum: WalletType })
  @IsOptional()
  @IsEnum(WalletType)
  type?: WalletType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  color?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  icon?: string;
}

export class ArchiveWalletDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  isArchived!: boolean;
}
