import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type DebtRepaymentDocument = HydratedDocument<DebtRepayment>;

@Schema({
  collection: 'debt_repayments',
  timestamps: true,
})
export class DebtRepayment {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Debt', required: true })
  debtId!: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  amountMinor!: bigint;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  principalPaidMinor!: bigint;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true, default: 0n })
  interestPaidMinor!: bigint;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true })
  walletId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Transaction', required: true })
  transactionId!: Types.ObjectId;

  @Prop({ type: Date, required: true })
  repaymentDate!: Date;

  createdAt!: Date;
  updatedAt!: Date;
}

export const DebtRepaymentSchema = SchemaFactory.createForClass(DebtRepayment);
DebtRepaymentSchema.index({ userId: 1, debtId: 1, repaymentDate: -1 });
