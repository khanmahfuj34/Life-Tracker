import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ConflictResolutionStrategy,
  SyncConflict,
  SyncEntityType,
  SyncOperationResult,
  SyncOperationStatus,
  SyncOperationType,
  SyncPushResponse,
  TransactionType,
} from '../shared';
import { BillsService } from '../bills/bills.service';
import { BudgetsService } from '../budgets/budgets.service';
import { CategoriesService } from '../categories/categories.service';
import { parseObjectId } from '../common/utils/object-id.util';
import { SavingsService } from '../savings/savings.service';
import { Transaction, TransactionDocument } from '../transactions/schemas/transaction.schema';
import { TransactionsService } from '../transactions/transactions.service';
import { WalletsService } from '../wallets/wallets.service';
import { SyncPushDto } from './dto/sync.dto';
import { SyncOperation, SyncOperationDocument } from './schemas/sync-operation.schema';

function asOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

@Injectable()
export class SyncService {
  constructor(
    @InjectModel(SyncOperation.name)
    private readonly syncOperationModel: Model<SyncOperationDocument>,
    @InjectModel(Transaction.name)
    private readonly transactionModel: Model<TransactionDocument>,
    private readonly transactionsService: TransactionsService,
    private readonly walletsService: WalletsService,
    private readonly categoriesService: CategoriesService,
    private readonly budgetsService: BudgetsService,
    private readonly savingsService: SavingsService,
    private readonly billsService: BillsService,
  ) {}

  async push(userId: string, dto: SyncPushDto): Promise<SyncPushResponse> {
    const uid = parseObjectId(userId, 'userId');
    let processed = 0;
    let rejected = 0;
    const conflicts: SyncConflict[] = [];
    const results: SyncOperationResult[] = [];

    for (const op of dto.operations) {
      const existingOp = await this.syncOperationModel
        .findOne({ userId: uid, clientMutationId: op.clientMutationId })
        .exec();

      if (existingOp) {
        results.push({
          clientMutationId: op.clientMutationId,
          status: existingOp.status,
          entityId: existingOp.result?.entityId.toString(),
          serverVersion: existingOp.result?.serverVersion,
        });
        if (existingOp.status === SyncOperationStatus.PROCESSED) processed += 1;
        else rejected += 1;
        continue;
      }

      try {
        if (op.entityType === SyncEntityType.TRANSACTION) {
          if (op.operation === SyncOperationType.CREATE) {
            const txType = op.payload.type as TransactionType;
            let created;

            if (txType === TransactionType.TRANSFER) {
              created = await this.transactionsService.createTransfer(userId, {
                fromWalletId: asOptionalString(op.payload.fromWalletId) ?? '',
                toWalletId: asOptionalString(op.payload.toWalletId) ?? '',
                amount: asOptionalString(op.payload.amount) ?? '',
                description: asOptionalString(op.payload.description) ?? 'Offline Transfer',
                note: asOptionalString(op.payload.note),
                transactionDate: asOptionalString(op.payload.transactionDate) ?? op.createdAt,
                clientMutationId: op.clientMutationId,
              });
            } else {
              created = await this.transactionsService.create(userId, {
                type: txType,
                amount: asOptionalString(op.payload.amount) ?? '',
                walletId: asOptionalString(op.payload.walletId),
                categoryId: asOptionalString(op.payload.categoryId),
                description: asOptionalString(op.payload.description) ?? 'Offline Transaction',
                note: asOptionalString(op.payload.note),
                transactionDate: asOptionalString(op.payload.transactionDate) ?? op.createdAt,
                clientMutationId: op.clientMutationId,
              });
            }

            await this.syncOperationModel.create({
              userId: uid,
              clientMutationId: op.clientMutationId,
              entityType: op.entityType,
              operation: op.operation,
              status: SyncOperationStatus.PROCESSED,
              result: {
                entityId: new Types.ObjectId(created.id),
                serverVersion: created.version,
              },
            });

            processed += 1;
            results.push({
              clientMutationId: op.clientMutationId,
              status: SyncOperationStatus.PROCESSED,
              entityId: created.id,
              serverVersion: created.version,
            });
            continue;
          }

          if (op.operation === SyncOperationType.UPDATE && op.entityId) {
            const current = await this.transactionModel
              .findOne({ _id: parseObjectId(op.entityId, 'entityId'), userId: uid })
              .exec();

            if (
              current &&
              op.expectedVersion !== undefined &&
              current.version !== op.expectedVersion
            ) {
              conflicts.push({
                clientMutationId: op.clientMutationId,
                entityType: op.entityType,
                entityId: current._id.toString(),
                expectedVersion: op.expectedVersion,
                serverVersion: current.version,
                serverData: this.transactionsService.toResponse(current) as unknown as Record<
                  string,
                  unknown
                >,
                clientData: op.payload,
                recommendedStrategy: ConflictResolutionStrategy.KEEP_SERVER,
              });
              rejected += 1;
              results.push({
                clientMutationId: op.clientMutationId,
                status: SyncOperationStatus.REJECTED,
                reason: 'Version conflict detected',
              });
              continue;
            }

            const updated = await this.transactionsService.update(userId, op.entityId, {
              amount: asOptionalString(op.payload.amount),
              description: asOptionalString(op.payload.description),
              note: asOptionalString(op.payload.note),
              transactionDate: asOptionalString(op.payload.transactionDate),
            });

            await this.syncOperationModel.create({
              userId: uid,
              clientMutationId: op.clientMutationId,
              entityType: op.entityType,
              operation: op.operation,
              status: SyncOperationStatus.PROCESSED,
              result: {
                entityId: new Types.ObjectId(updated.id),
                serverVersion: updated.version,
              },
            });

            processed += 1;
            results.push({
              clientMutationId: op.clientMutationId,
              status: SyncOperationStatus.PROCESSED,
              entityId: updated.id,
              serverVersion: updated.version,
            });
            continue;
          }

          if (op.operation === SyncOperationType.DELETE && op.entityId) {
            const voided = await this.transactionsService.voidTransaction(userId, op.entityId);
            await this.syncOperationModel.create({
              userId: uid,
              clientMutationId: op.clientMutationId,
              entityType: op.entityType,
              operation: op.operation,
              status: SyncOperationStatus.PROCESSED,
              result: {
                entityId: new Types.ObjectId(voided.id),
                serverVersion: voided.version,
              },
            });

            processed += 1;
            results.push({
              clientMutationId: op.clientMutationId,
              status: SyncOperationStatus.PROCESSED,
              entityId: voided.id,
              serverVersion: voided.version,
            });
            continue;
          }
        }

        rejected += 1;
        results.push({
          clientMutationId: op.clientMutationId,
          status: SyncOperationStatus.REJECTED,
          reason: `Unsupported sync operation ${op.entityType}:${op.operation}`,
        });
      } catch (error) {
        rejected += 1;
        results.push({
          clientMutationId: op.clientMutationId,
          status: SyncOperationStatus.REJECTED,
          reason: error instanceof Error ? error.message : 'Mutation failed',
        });
      }
    }

    return {
      processed,
      rejected,
      conflicts,
      results,
      serverCursor: new Date().toISOString(),
    };
  }

  async pull(userId: string) {
    const [walletsData, categories, transactionsData, budgets, savings, bills] = await Promise.all([
      this.walletsService.list(userId, true),
      this.categoriesService.list(userId, undefined, true),
      this.transactionsService.list(userId, { page: 1, limit: 100 }),
      this.budgetsService.list(userId),
      this.savingsService.listGoals(userId),
      this.billsService.list(userId),
    ]);

    return {
      cursor: new Date().toISOString(),
      wallets: walletsData.wallets,
      categories,
      transactions: transactionsData.items,
      budgets,
      savings,
      bills,
    };
  }

  async status(userId: string) {
    const uid = parseObjectId(userId, 'userId');
    const totalProcessed = await this.syncOperationModel
      .countDocuments({ userId: uid, status: SyncOperationStatus.PROCESSED })
      .exec();

    return {
      totalProcessed,
      serverTime: new Date().toISOString(),
    };
  }
}
