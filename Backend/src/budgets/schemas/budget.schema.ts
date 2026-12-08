import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { BUDGET_ALERT_THRESHOLDS, BudgetPeriod } from '../../shared';

export type BudgetDocument = HydratedDocument<Budget>;

@Schema({
  collection: 'budgets',
  timestamps: true,
})
export class Budget {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 100 })
  name!: string;

  @Prop({ type: Types.ObjectId, ref: 'Category', default: null })
  categoryId?: Types.ObjectId | null;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  amountMinor!: bigint;

  @Prop({ type: String, enum: Object.values(BudgetPeriod), required: true })
  period!: BudgetPeriod;

  @Prop({ type: Date, required: true })
  startDate!: Date;

  @Prop({ type: Date, required: true })
  endDate!: Date;

  @Prop({ type: [Number], default: [...BUDGET_ALERT_THRESHOLDS] })
  alertThresholds!: number[];

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Number, default: 1 })
  version!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const BudgetSchema = SchemaFactory.createForClass(Budget);
BudgetSchema.index({ userId: 1, startDate: 1, endDate: 1 });
