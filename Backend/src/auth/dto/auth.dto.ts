import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { STRONG_PASSWORD_REGEX } from '../../users/dto/change-password.dto';

export class RegisterDto {
  @ApiProperty({ example: 'Ahsan Rahman' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiProperty({ example: 'ahsan@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'StrongPass@123',
    description: 'Minimum 8 chars with uppercase, lowercase, digit, and special character',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(STRONG_PASSWORD_REGEX, {
    message: 'Password must include uppercase, lowercase, number, and special character',
  })
  password!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'ahsan@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongPass@123' })
  @IsString()
  @MinLength(1)
  password!: string;
}

export class RefreshTokenDto {
  @ApiPropertyOptional({
    description: 'Fallback refresh token when HttpOnly cookie is not used',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  refreshToken?: string;
}

export class VerifyEmailDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  token!: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'ahsan@example.com' })
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  token!: string;

  @ApiProperty({
    example: 'NewStrongPass@123',
    description: 'Minimum 8 chars with uppercase, lowercase, digit, and special character',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(STRONG_PASSWORD_REGEX, {
    message: 'Password must include uppercase, lowercase, number, and special character',
  })
  newPassword!: string;
}
