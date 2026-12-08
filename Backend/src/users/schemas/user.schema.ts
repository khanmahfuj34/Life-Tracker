import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import {
  DEFAULT_CURRENCY,
  DEFAULT_TIMEZONE,
  LanguagePreference,
  ThemePreference,
  UserStatus,
} from '../../shared';

@Schema({ _id: false })
export class UserPreferencesSchema {
  @Prop({ type: String, default: DEFAULT_CURRENCY, enum: [DEFAULT_CURRENCY] })
  currency!: 'BDT';

  @Prop({ type: String, default: DEFAULT_TIMEZONE })
  timezone!: string;

  @Prop({ type: String, enum: Object.values(LanguagePreference), default: LanguagePreference.EN })
  language!: LanguagePreference;

  @Prop({ type: String, enum: Object.values(ThemePreference), default: ThemePreference.SYSTEM })
  theme!: ThemePreference;
}

export type UserDocument = HydratedDocument<User>;

@Schema({
  collection: 'users',
  timestamps: true,
  toJSON: {
    transform: (_doc, ret: Record<string, unknown>) => {
      delete ret.passwordHash;
      delete ret.emailVerificationTokenHash;
      delete ret.emailVerificationExpiresAt;
      delete ret.passwordResetTokenHash;
      delete ret.passwordResetExpiresAt;
      return ret;
    },
  },
})
export class User {
  @Prop({ type: String, required: true, trim: true, minlength: 2, maxlength: 80 })
  name!: string;

  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: String, required: true, select: false })
  passwordHash!: string;

  @Prop({ type: Boolean, default: false })
  emailVerified!: boolean;

  @Prop({ type: Date, default: null })
  emailVerifiedAt?: Date | null;

  @Prop({ type: String, default: null, select: false })
  emailVerificationTokenHash?: string | null;

  @Prop({ type: Date, default: null, select: false })
  emailVerificationExpiresAt?: Date | null;

  @Prop({ type: String, default: null, select: false })
  passwordResetTokenHash?: string | null;

  @Prop({ type: Date, default: null, select: false })
  passwordResetExpiresAt?: Date | null;

  @Prop({
    type: UserPreferencesSchema,
    default: () => ({
      currency: DEFAULT_CURRENCY,
      timezone: DEFAULT_TIMEZONE,
      language: LanguagePreference.EN,
      theme: ThemePreference.SYSTEM,
    }),
  })
  preferences!: UserPreferencesSchema;

  @Prop({ type: String, enum: Object.values(UserStatus), default: UserStatus.ACTIVE })
  status!: UserStatus;

  createdAt!: Date;
  updatedAt!: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
