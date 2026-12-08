import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';

export interface RecordAuditInput {
  userId: Types.ObjectId | string;
  action: string;
  entityType: string;
  entityId?: Types.ObjectId | string | null;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectModel(AuditLog.name) private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async record(input: RecordAuditInput, session?: ClientSession): Promise<void> {
    await this.auditLogModel.create(
      [
        {
          userId:
            typeof input.userId === 'string' ? new Types.ObjectId(input.userId) : input.userId,
          action: input.action,
          entityType: input.entityType,
          entityId: input.entityId
            ? typeof input.entityId === 'string'
              ? new Types.ObjectId(input.entityId)
              : input.entityId
            : null,
          metadata: input.metadata ?? {},
        },
      ],
      session ? { session } : undefined,
    );
  }
}
