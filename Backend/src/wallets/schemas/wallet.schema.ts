import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { DEFAULT_CURRENCY, WalletType } from '../../shared';

export type WalletDocument = HydratedDocument<Wallet>;

@Schema({
  collection: 'wallets',
  timestamps: true,
})
export class Wallet {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 80 })
  name!: string;

  @Prop({ type: String, enum: Object.values(WalletType), required: true })
  type!: WalletType;

  @Prop({ type: String, default: DEFAULT_CURRENCY, enum: [DEFAULT_CURRENCY] })
  currency!: 'BDT';

  @Prop({ type: MongooseSchema.Types.BigInt, required: true, default: 0n })
  openingBalanceMinor!: bigint;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true, default: 0n })
  balanceMinor!: bigint;

  @Prop({ type: String, default: '#10b981' })
  color?: string;

  @Prop({ type: String, default: 'wallet' })
  icon?: string;

  @Prop({ type: Boolean, default: false })
  isArchived!: boolean;

  @Prop({ type: Number, default: 1 })
  version!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const WalletSchema = SchemaFactory.createForClass(Wallet);
WalletSchema.index({ userId: 1, isArchived: 1 });
