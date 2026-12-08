import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type SavingsContributionDocument = HydratedDocument<SavingsContribution>;

@Schema({
  collection: 'savings_contributions',
  timestamps: true,
})
export class SavingsContribution {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SavingsGoal', required: true })
  goalId!: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  amountMinor!: bigint;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true })
  sourceWalletId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true })
  destinationWalletId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Transaction', required: true })
  transferTransactionId!: Types.ObjectId;

  @Prop({ type: Date, required: true })
  contributionDate!: Date;

  createdAt!: Date;
  updatedAt!: Date;
}

export const SavingsContributionSchema = SchemaFactory.createForClass(SavingsContribution);
SavingsContributionSchema.index({ userId: 1, goalId: 1, contributionDate: -1 });
