import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as argon2 from 'argon2';
import { Model } from 'mongoose';
import { UserProfile, UserStatus } from '../shared';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User, UserDocument } from './schemas/user.schema';
import { RefreshToken, RefreshTokenDocument } from '../auth/schemas/refresh-token.schema';

export const ARGON2_OPTIONS: argon2.Options & { raw?: false } = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
};

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(RefreshToken.name) private readonly refreshTokenModel: Model<RefreshTokenDocument>,
  ) {}

  async findByEmail(email: string, includePasswordHash = false): Promise<UserDocument | null> {
    const query = this.userModel.findOne({
      email: email.trim().toLowerCase(),
      status: { $ne: UserStatus.DELETED },
    });

    if (includePasswordHash) {
      query.select('+passwordHash');
    }

    return query.exec();
  }

  async findById(userId: string, includePasswordHash = false): Promise<UserDocument | null> {
    const query = this.userModel.findOne({
      _id: userId,
      status: { $ne: UserStatus.DELETED },
    });

    if (includePasswordHash) {
      query.select('+passwordHash');
    }

    return query.exec();
  }

  async findByVerificationTokenHash(tokenHash: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: { $gt: new Date() },
        status: { $ne: UserStatus.DELETED },
      })
      .select('+emailVerificationTokenHash +emailVerificationExpiresAt')
      .exec();
  }

  async findByPasswordResetTokenHash(tokenHash: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
        status: { $ne: UserStatus.DELETED },
      })
      .select('+passwordResetTokenHash +passwordResetExpiresAt')
      .exec();
  }

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    emailVerificationTokenHash: string;
    emailVerificationExpiresAt: Date;
  }): Promise<UserDocument> {
    return this.userModel.create({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      emailVerified: false,
      emailVerificationTokenHash: input.emailVerificationTokenHash,
      emailVerificationExpiresAt: input.emailVerificationExpiresAt,
    });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserProfile> {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.name !== undefined) {
      user.name = dto.name.trim();
    }

    if (dto.preferences) {
      user.preferences = {
        currency: 'BDT',
        timezone: dto.preferences.timezone ?? user.preferences.timezone,
        language: dto.preferences.language ?? user.preferences.language,
        theme: dto.preferences.theme ?? user.preferences.theme,
      };
    }

    await user.save();
    return this.toPublicUser(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.findById(userId, true);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isValid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!isValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    user.passwordHash = await argon2.hash(dto.newPassword, ARGON2_OPTIONS);
    await user.save();

    await this.refreshTokenModel.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  toPublicUser(user: UserDocument): UserProfile {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
      preferences: {
        currency: user.preferences.currency,
        timezone: user.preferences.timezone,
        language: user.preferences.language,
        theme: user.preferences.theme,
      },
      status: user.status,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
