import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { Model, Types } from 'mongoose';
import { AuthSessionResponse, UserProfile } from '../shared';
import { MailService } from '../common/services/mail.service';
import { ARGON2_OPTIONS, UsersService } from '../users/users.service';
import { UserDocument } from '../users/schemas/user.schema';
import { LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto';
import { RefreshToken, RefreshTokenDocument } from './schemas/refresh-token.schema';

interface RefreshTokenPayload {
  sub: string;
  jti: string;
  familyId: string;
  type: 'refresh';
}

export interface AuthTokensResult {
  session: AuthSessionResponse;
  refreshToken: string;
  refreshMaxAgeMs: number;
}

export interface RequestMetadata {
  userAgent?: string;
  ipAddress?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    @InjectModel(RefreshToken.name)
    private readonly refreshTokenModel: Model<RefreshTokenDocument>,
  ) {}

  async register(dto: RegisterDto, meta: RequestMetadata): Promise<AuthTokensResult> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password, ARGON2_OPTIONS);
    const verificationToken = randomBytes(32).toString('hex');
    const verificationTokenHash = this.hashOpaqueToken(verificationToken);
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await this.usersService.createUser({
      name: dto.name,
      email: dto.email,
      passwordHash,
      emailVerificationTokenHash: verificationTokenHash,
      emailVerificationExpiresAt: verificationExpiresAt,
    });

    const frontendUrl = this.configService.get<string>('frontendUrl') ?? 'http://localhost:3000';
    const verificationUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;
    await this.mailService.sendVerificationEmail(user.email, verificationUrl);

    return this.issueSessionTokens(user, meta);
  }

  async login(dto: LoginDto, meta: RequestMetadata): Promise<AuthTokensResult> {
    const user = await this.usersService.findByEmail(dto.email, true);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueSessionTokens(user, meta);
  }

  async refresh(rawRefreshToken: string, meta: RequestMetadata): Promise<AuthTokensResult> {
    const payload = await this.verifyRefreshJwt(rawRefreshToken);

    const storedToken = await this.refreshTokenModel.findOne({ jti: payload.jti }).exec();
    if (!storedToken) {
      throw new UnauthorizedException('Refresh session not found');
    }

    // Reuse detection: if a previously rotated or revoked token is presented again,
    // revoke the entire token family to protect the user session.
    if (storedToken.revokedAt) {
      this.logger.warn(
        `Refresh token reuse detected for user=${storedToken.userId.toString()} family=${storedToken.familyId}`,
      );
      await this.refreshTokenModel.updateMany(
        { familyId: storedToken.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
      throw new UnauthorizedException('Refresh token reuse detected. Please log in again.');
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    const matchesHash = await argon2.verify(storedToken.tokenHash, rawRefreshToken);
    if (!matchesHash) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User account is unavailable');
    }

    const nextJti = randomUUID();
    const nextTokens = await this.issueSessionTokens(user, meta, storedToken.familyId, nextJti);

    storedToken.revokedAt = new Date();
    storedToken.replacedByJti = nextJti;
    await storedToken.save();

    return nextTokens;
  }

  async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }

    try {
      const payload = await this.verifyRefreshJwt(rawRefreshToken);
      await this.refreshTokenModel.updateOne(
        { jti: payload.jti, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    } catch {
      // Idempotent logout: ignore expired or malformed tokens when clearing cookies.
    }
  }

  async logoutAll(userId: string): Promise<void> {
    await this.refreshTokenModel.updateMany(
      { userId: new Types.ObjectId(userId), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  async getCurrentUser(userId: string): Promise<UserProfile> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return this.usersService.toPublicUser(user);
  }

  async verifyEmail(token: string): Promise<UserProfile> {
    const tokenHash = this.hashOpaqueToken(token);
    const user = await this.usersService.findByVerificationTokenHash(tokenHash);
    if (!user) {
      throw new BadRequestException('Verification token is invalid or has expired');
    }

    user.emailVerified = true;
    user.emailVerifiedAt = new Date();
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpiresAt = null;
    await user.save();

    return this.usersService.toPublicUser(user);
  }

  async resendVerification(userId: string): Promise<void> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (user.emailVerified) {
      throw new BadRequestException('Email address is already verified');
    }

    const token = randomBytes(32).toString('hex');
    user.emailVerificationTokenHash = this.hashOpaqueToken(token);
    user.emailVerificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const frontendUrl = this.configService.get<string>('frontendUrl') ?? 'http://localhost:3000';
    await this.mailService.sendVerificationEmail(
      user.email,
      `${frontendUrl}/verify-email?token=${token}`,
    );
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      // Do not leak whether an account exists.
      return;
    }

    const token = randomBytes(32).toString('hex');
    user.passwordResetTokenHash = this.hashOpaqueToken(token);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const frontendUrl = this.configService.get<string>('frontendUrl') ?? 'http://localhost:3000';
    await this.mailService.sendPasswordResetEmail(
      user.email,
      `${frontendUrl}/reset-password?token=${token}`,
    );
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const tokenHash = this.hashOpaqueToken(dto.token);
    const user = await this.usersService.findByPasswordResetTokenHash(tokenHash);
    if (!user) {
      throw new BadRequestException('Password reset token is invalid or has expired');
    }

    user.passwordHash = await argon2.hash(dto.newPassword, ARGON2_OPTIONS);
    user.passwordResetTokenHash = null;
    user.passwordResetExpiresAt = null;
    await user.save();

    await this.logoutAll(user._id.toString());
  }

  private async issueSessionTokens(
    user: UserDocument,
    meta: RequestMetadata,
    existingFamilyId?: string,
    explicitJti?: string,
  ): Promise<AuthTokensResult> {
    const accessSecret = this.configService.get<string>('jwt.accessSecret') ?? '';
    const refreshSecret = this.configService.get<string>('jwt.refreshSecret') ?? '';
    const accessExpiresIn = this.configService.get<string>('jwt.accessExpiresIn') ?? '15m';
    const refreshExpiresIn = this.configService.get<string>('jwt.refreshExpiresIn') ?? '30d';

    const jti = explicitJti ?? randomUUID();
    const familyId = existingFamilyId ?? randomUUID();

    const refreshMaxAgeMs = this.parseDurationMs(refreshExpiresIn, 30 * 24 * 60 * 60 * 1000);
    const accessExpiresInSeconds = Math.floor(
      this.parseDurationMs(accessExpiresIn, 15 * 60 * 1000) / 1000,
    );
    const refreshExpiresInSeconds = Math.floor(refreshMaxAgeMs / 1000);

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        {
          sub: user._id.toString(),
          email: user.email,
          emailVerified: user.emailVerified,
          type: 'access',
        },
        { secret: accessSecret, expiresIn: accessExpiresInSeconds },
      ),
      this.jwtService.signAsync(
        {
          sub: user._id.toString(),
          jti,
          familyId,
          type: 'refresh',
        },
        { secret: refreshSecret, expiresIn: refreshExpiresInSeconds },
      ),
    ]);

    const tokenHash = await argon2.hash(refreshToken, ARGON2_OPTIONS);
    await this.refreshTokenModel.create({
      jti,
      familyId,
      userId: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + refreshMaxAgeMs),
      userAgent: meta.userAgent ?? null,
      ipAddress: meta.ipAddress ?? null,
    });

    return {
      session: {
        accessToken,
        refreshToken,
        expiresInSeconds: accessExpiresInSeconds,
        user: this.usersService.toPublicUser(user),
      },
      refreshToken,
      refreshMaxAgeMs,
    };
  }

  private async verifyRefreshJwt(token: string): Promise<RefreshTokenPayload> {
    const refreshSecret = this.configService.get<string>('jwt.refreshSecret') ?? '';
    try {
      const payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(token, {
        secret: refreshSecret,
      });
      if (payload.type !== 'refresh' || !payload.jti || !payload.sub) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  private hashOpaqueToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private parseDurationMs(duration: string, fallbackMs: number): number {
    const match = /^(\d+)([smhd])$/.exec(duration.trim());
    if (!match) {
      return fallbackMs;
    }
    const amount = Number(match[1]);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return amount * (multipliers[unit] ?? 1000);
  }
}
