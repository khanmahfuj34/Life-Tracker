import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { CategoryType, RecurringFrequency } from '../../shared';

export type RecurringRuleDocument = HydratedDocument<RecurringRule>;

@Schema({
  collection: 'recurring_rules',
  timestamps: true,
})
export class RecurringRule {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(CategoryType), required: true })
  type!: CategoryType;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  amountMinor!: bigint;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true })
  walletId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Category', default: null })
  categoryId?: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(RecurringFrequency), required: true })
  frequency!: RecurringFrequency;

  @Prop({ type: Date, required: true })
  startDate!: Date;

  @Prop({ type: Date, required: true })
  nextRunAt!: Date;

  @Prop({ type: Date, default: null })
  endDate?: Date | null;

  @Prop({ type: Date, default: null })
  lastGeneratedAt?: Date | null;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  createdAt!: Date;
  updatedAt!: Date;
}

export const RecurringRuleSchema = SchemaFactory.createForClass(RecurringRule);
RecurringRuleSchema.index({ userId: 1, isActive: 1, nextRunAt: 1 });
