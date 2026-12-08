import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { BillFrequency, BillStatus } from '../../shared';

export type BillDocument = HydratedDocument<Bill>;

@Schema({
  collection: 'bills',
  timestamps: true,
})
export class Bill {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 120 })
  title!: string;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  amountMinor!: bigint;

  @Prop({ type: Types.ObjectId, ref: 'Category', default: null })
  categoryId?: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', default: null })
  walletId?: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(BillFrequency), required: true })
  frequency!: BillFrequency;

  @Prop({ type: Date, required: true })
  dueDate!: Date;

  @Prop({ type: Date, default: null })
  nextDueDate?: Date | null;

  @Prop({ type: [Number], default: [3, 1, 0] })
  reminderDays!: number[];

  @Prop({ type: String, enum: Object.values(BillStatus), default: BillStatus.ACTIVE })
  status!: BillStatus;

  @Prop({ type: Number, default: 1 })
  version!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const BillSchema = SchemaFactory.createForClass(Bill);
BillSchema.index({ userId: 1, nextDueDate: 1 });
