import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  SyncEntityType,
  SyncOperationStatus,
  SyncOperationType,
} from '../../shared';

@Schema({ _id: false })
export class SyncOperationResultSchema {
  @Prop({ type: Types.ObjectId, required: true })
  entityId!: Types.ObjectId;

  @Prop({ type: Number, required: true })
  serverVersion!: number;
}

export type SyncOperationDocument = HydratedDocument<SyncOperation>;

@Schema({
  collection: 'sync_operations',
  timestamps: { createdAt: true, updatedAt: false },
})
export class SyncOperation {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true })
  clientMutationId!: string;

  @Prop({ type: String, enum: Object.values(SyncEntityType), required: true })
  entityType!: SyncEntityType;

  @Prop({ type: String, enum: Object.values(SyncOperationType), required: true })
  operation!: SyncOperationType;

  @Prop({ type: String, enum: Object.values(SyncOperationStatus), required: true })
  status!: SyncOperationStatus;

  @Prop({ type: SyncOperationResultSchema, default: null })
  result?: SyncOperationResultSchema | null;

  createdAt!: Date;
}

export const SyncOperationSchema = SchemaFactory.createForClass(SyncOperation);
SyncOperationSchema.index({ userId: 1, clientMutationId: 1 }, { unique: true });
