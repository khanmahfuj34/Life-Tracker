import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { DebtStatus, DebtType } from '../../shared';

export type DebtDocument = HydratedDocument<Debt>;

@Schema({
  collection: 'debts',
  timestamps: true,
})
export class Debt {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(DebtType), required: true })
  type!: DebtType;

  @Prop({ type: String, required: true, trim: true, maxlength: 100 })
  personName!: string;

  @Prop({ type: String, trim: true, maxlength: 120, default: null })
  contact?: string | null;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  principalAmountMinor!: bigint;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  outstandingAmountMinor!: bigint;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true, default: 0n })
  interestAmountMinor!: bigint;

  @Prop({ type: Date, default: null })
  dueDate?: Date | null;

  @Prop({ type: String, enum: Object.values(DebtStatus), default: DebtStatus.PENDING })
  status!: DebtStatus;

  @Prop({ type: String, trim: true, maxlength: 500, default: null })
  description?: string | null;

  @Prop({ type: Number, default: 1 })
  version!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const DebtSchema = SchemaFactory.createForClass(Debt);
DebtSchema.index({ userId: 1, status: 1 });
