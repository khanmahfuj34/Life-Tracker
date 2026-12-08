import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { DEFAULT_CURRENCY, TransactionStatus, TransactionType } from '../../shared';

@Schema({ _id: false })
export class TransferDetails {
  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true })
  fromWalletId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true })
  toWalletId!: Types.ObjectId;
}

export type TransactionDocument = HydratedDocument<Transaction>;

@Schema({
  collection: 'transactions',
  timestamps: true,
})
export class Transaction {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(TransactionType), required: true })
  type!: TransactionType;

  @Prop({ type: MongooseSchema.Types.BigInt, required: true })
  amountMinor!: bigint;

  @Prop({ type: String, default: DEFAULT_CURRENCY, enum: [DEFAULT_CURRENCY] })
  currency!: 'BDT';

  @Prop({ type: Types.ObjectId, ref: 'Category', default: null })
  categoryId?: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', default: null })
  walletId?: Types.ObjectId | null;

  @Prop({ type: TransferDetails, default: null })
  transfer?: TransferDetails | null;

  @Prop({ type: String, required: true, trim: true, maxlength: 240 })
  description!: string;

  @Prop({ type: String, trim: true, maxlength: 1000, default: null })
  note?: string | null;

  @Prop({ type: Date, required: true })
  transactionDate!: Date;

  @Prop({ type: [String], default: [] })
  tags!: string[];

  @Prop({ type: [Types.ObjectId], default: [] })
  attachmentIds!: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'RecurringRule', default: null })
  recurringRuleId?: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Bill', default: null })
  billId?: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(TransactionStatus), default: TransactionStatus.POSTED })
  status!: TransactionStatus;

  @Prop({ type: String, default: undefined })
  clientMutationId?: string;

  @Prop({ type: Number, default: 1 })
  version!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);
TransactionSchema.index({ userId: 1, transactionDate: -1 });
TransactionSchema.index({ userId: 1, type: 1, transactionDate: -1 });
TransactionSchema.index({ userId: 1, walletId: 1, transactionDate: -1 });
TransactionSchema.index(
  { userId: 1, clientMutationId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientMutationId: { $type: 'string' } },
  },
);
