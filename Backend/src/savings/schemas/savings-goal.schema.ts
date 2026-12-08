import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { SavingsGoalStatus } from '../../shared';

export type SavingsGoalDocument = HydratedDocument<SavingsGoal>;

@Schema({
  collection: 'savings_goals',
  timestamps: true,
})
export class SavingsGoal {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 100 })
  title!: string;

  @Prop({ type: String, trim: true, maxlength: 500, default: null })
  description?: string | null;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  targetAmountMinor!: bigint;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true, default: 0n })
  currentAmountMinor!: bigint;

  @Prop({ type: Date, default: null })
  targetDate?: Date | null;

  @Prop({ type: String, enum: Object.values(SavingsGoalStatus), default: SavingsGoalStatus.ACTIVE })
  status!: SavingsGoalStatus;

  @Prop({ type: Number, default: 1 })
  version!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const SavingsGoalSchema = SchemaFactory.createForClass(SavingsGoal);
SavingsGoalSchema.index({ userId: 1, status: 1 });
