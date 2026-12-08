import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, FilterQuery, Model, Types } from 'mongoose';
import {
  PaginationMeta,
  TransactionStatus,
  TransactionType,
  WalletType,
} from '../shared';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CategoriesService } from '../categories/categories.service';
import { assertPositiveMinor } from '../common/utils/money.util';
import { parseObjectId } from '../common/utils/object-id.util';
import { runInTransaction } from '../database/transaction.helper';
import { Wallet, WalletDocument } from '../wallets/schemas/wallet.schema';
import {
  CreateTransactionDto,
  CreateTransferDto,
  ListTransactionsQueryDto,
  UpdateTransactionDto,
} from './dto/transaction.dto';
import { Transaction, TransactionDocument } from './schemas/transaction.schema';

export interface TransactionResponse {
  id: string;
  userId: string;
  type: TransactionType;
  amountMinor: string;
  currency: 'BDT';
  categoryId: string | null;
  walletId: string | null;
  transfer: { fromWalletId: string; toWalletId: string } | null;
  description: string;
  note: string | null;
  transactionDate: string;
  tags: string[];
  billId: string | null;
  recurringRuleId: string | null;
  status: TransactionStatus;
  clientMutationId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class TransactionsService implements OnModuleInit {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Transaction.name) private readonly transactionModel: Model<TransactionDocument>,
    @InjectModel(Wallet.name) private readonly walletModel: Model<WalletDocument>,
    private readonly categoriesService: CategoriesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      const indexes = await this.transactionModel.collection.indexes();
      const legacyIndex = indexes.find(
        (idx) => idx.name === 'userId_1_clientMutationId_1' && !idx.partialFilterExpression,
      );
      if (legacyIndex) {
        this.logger.log(
          'Migrating legacy sparse userId_1_clientMutationId_1 index to partial unique index...',
        );
        await this.transactionModel.collection.dropIndex('userId_1_clientMutationId_1');
        await this.transactionModel.syncIndexes();
      }
    } catch (error) {
      this.logger.warn(
        `Skipping transaction index migration check: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }
  }

  async create(
    userId: string,
    dto: CreateTransactionDto,
    externalSession?: ClientSession,
    extraRefs?: { billId?: Types.ObjectId; recurringRuleId?: Types.ObjectId },
  ): Promise<TransactionResponse> {
    const uid = parseObjectId(userId, 'userId');
    const walletObjectId = dto.walletId ? parseObjectId(dto.walletId, 'walletId') : null;
    const amountMinor = assertPositiveMinor(dto.amount);

    if (dto.clientMutationId) {
      const existing = await this.transactionModel
        .findOne({ userId: uid, clientMutationId: dto.clientMutationId })
        .exec();
      if (existing) {
        return this.toResponse(existing);
      }
    }

    let categoryObjectId: Types.ObjectId | null = null;
    if (dto.categoryId) {
      categoryObjectId = parseObjectId(dto.categoryId, 'categoryId');
      await this.categoriesService.findAccessibleCategory(categoryObjectId, uid);
    }

    const work = async (session: ClientSession): Promise<TransactionResponse> => {
      let wallet: WalletDocument | null = null;

      if (walletObjectId) {
        wallet = await this.walletModel
          .findOne({ _id: walletObjectId, userId: uid, isArchived: false })
          .session(session)
          .exec();

        if (!wallet) {
          throw new NotFoundException('Active wallet not found');
        }
      } else {
        wallet =
          (await this.walletModel
            .findOne({ userId: uid, type: WalletType.CASH, isArchived: false })
            .session(session)
            .exec()) ??
          (await this.walletModel
            .findOne({ userId: uid, isArchived: false })
            .sort({ createdAt: 1 })
            .session(session)
            .exec());

        if (!wallet) {
          const [createdWallet] = await this.walletModel.create(
            [
              {
                userId: uid,
                name: 'Cash',
                type: WalletType.CASH,
                currency: 'BDT',
                openingBalanceMinor: 0n,
                balanceMinor: 0n,
                color: '#059669',
                icon: 'wallet',
                isArchived: false,
                version: 1,
              },
            ],
            { session },
          );
          wallet = createdWallet;

          await this.auditLogsService.record(
            {
              userId: uid,
              action: 'WALLET_CREATE',
              entityType: 'WALLET',
              entityId: wallet._id,
              metadata: { openingBalanceMinor: '0', type: WalletType.CASH, autoCreated: true },
            },
            session,
          );
        }
      }

      const delta = dto.type === TransactionType.INCOME ? amountMinor : -amountMinor;
      wallet.balanceMinor = wallet.balanceMinor + delta;
      wallet.version += 1;
      await wallet.save({ session });

      const [created] = await this.transactionModel.create(
        [
          {
            userId: uid,
            type: dto.type,
            amountMinor,
            currency: 'BDT',
            categoryId: categoryObjectId,
            walletId: wallet._id,
            description: dto.description.trim(),
            note: dto.note?.trim() ?? null,
            transactionDate: new Date(dto.transactionDate),
            tags: dto.tags ?? [],
            billId: extraRefs?.billId ?? null,
            recurringRuleId: extraRefs?.recurringRuleId ?? null,
            status: TransactionStatus.POSTED,
            ...(dto.clientMutationId ? { clientMutationId: dto.clientMutationId } : {}),
            version: 1,
          },
        ],
        { session },
      );

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'TRANSACTION_CREATE',
          entityType: 'TRANSACTION',
          entityId: created._id,
          metadata: { type: dto.type, amountMinor: amountMinor.toString() },
        },
        session,
      );

      return this.toResponse(created);
    };

    if (externalSession) {
      return work(externalSession);
    }
    return runInTransaction(this.connection, work);
  }

  async createTransfer(
    userId: string,
    dto: CreateTransferDto,
    externalSession?: ClientSession,
  ): Promise<TransactionResponse> {
    const uid = parseObjectId(userId, 'userId');
    const fromId = parseObjectId(dto.fromWalletId, 'fromWalletId');
    const toId = parseObjectId(dto.toWalletId, 'toWalletId');

    if (fromId.equals(toId)) {
      throw new BadRequestException('Source and destination wallets must be different');
    }

    const amountMinor = assertPositiveMinor(dto.amount);

    if (dto.clientMutationId) {
      const existing = await this.transactionModel
        .findOne({ userId: uid, clientMutationId: dto.clientMutationId })
        .exec();
      if (existing) {
        return this.toResponse(existing);
      }
    }

    const work = async (session: ClientSession): Promise<TransactionResponse> => {
      const [fromWallet, toWallet] = await Promise.all([
        this.walletModel
          .findOne({ _id: fromId, userId: uid, isArchived: false })
          .session(session)
          .exec(),
        this.walletModel
          .findOne({ _id: toId, userId: uid, isArchived: false })
          .session(session)
          .exec(),
      ]);

      if (!fromWallet) {
        throw new NotFoundException('Source wallet not found');
      }
      if (!toWallet) {
        throw new NotFoundException('Destination wallet not found');
      }

      fromWallet.balanceMinor = fromWallet.balanceMinor - amountMinor;
      fromWallet.version += 1;
      toWallet.balanceMinor = toWallet.balanceMinor + amountMinor;
      toWallet.version += 1;

      await fromWallet.save({ session });
      await toWallet.save({ session });

      const [created] = await this.transactionModel.create(
        [
          {
            userId: uid,
            type: TransactionType.TRANSFER,
            amountMinor,
            currency: 'BDT',
            transfer: {
              fromWalletId: fromWallet._id,
              toWalletId: toWallet._id,
            },
            description: dto.description.trim(),
            note: dto.note?.trim() ?? null,
            transactionDate: new Date(dto.transactionDate),
            tags: [],
            status: TransactionStatus.POSTED,
            ...(dto.clientMutationId ? { clientMutationId: dto.clientMutationId } : {}),
            version: 1,
          },
        ],
        { session },
      );

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'TRANSACTION_TRANSFER',
          entityType: 'TRANSACTION',
          entityId: created._id,
          metadata: {
            fromWalletId: fromWallet._id.toString(),
            toWalletId: toWallet._id.toString(),
            amountMinor: amountMinor.toString(),
          },
        },
        session,
      );

      return this.toResponse(created);
    };

    if (externalSession) {
      return work(externalSession);
    }
    return runInTransaction(this.connection, work);
  }

  async list(
    userId: string,
    query: ListTransactionsQueryDto,
  ): Promise<{ items: TransactionResponse[]; meta: PaginationMeta }> {
    const uid = parseObjectId(userId, 'userId');
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const filter: FilterQuery<TransactionDocument> = { userId: uid };
    if (query.includeVoided !== 'true') {
      filter.status = TransactionStatus.POSTED;
    }
    if (query.type) {
      filter.type = query.type;
    }
    if (query.walletId) {
      const wid = parseObjectId(query.walletId, 'walletId');
      filter.$or = [
        { walletId: wid },
        { 'transfer.fromWalletId': wid },
        { 'transfer.toWalletId': wid },
      ];
    }
    if (query.categoryId) {
      filter.categoryId = parseObjectId(query.categoryId, 'categoryId');
    }
    if (query.startDate || query.endDate) {
      const dateRange: Record<string, Date> = {};
      if (query.startDate) dateRange.$gte = new Date(query.startDate);
      if (query.endDate) dateRange.$lte = new Date(query.endDate);
      filter.transactionDate = dateRange;
    }
    if (query.search?.trim()) {
      const regex = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [{ $or: [{ description: regex }, { note: regex }, { tags: regex }] }];
    }

    const [docs, total] = await Promise.all([
      this.transactionModel
        .find(filter)
        .sort({ transactionDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.transactionModel.countDocuments(filter).exec(),
    ]);

    return {
      items: docs.map((doc) => this.toResponse(doc)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findById(userId: string, transactionId: string): Promise<TransactionResponse> {
    const uid = parseObjectId(userId, 'userId');
    const tid = parseObjectId(transactionId, 'transactionId');
    const tx = await this.transactionModel.findOne({ _id: tid, userId: uid }).exec();
    if (!tx) {
      throw new NotFoundException('Transaction not found');
    }
    return this.toResponse(tx);
  }

  async update(
    userId: string,
    transactionId: string,
    dto: UpdateTransactionDto,
  ): Promise<TransactionResponse> {
    const uid = parseObjectId(userId, 'userId');
    const tid = parseObjectId(transactionId, 'transactionId');

    return runInTransaction(this.connection, async (session) => {
      const tx = await this.transactionModel
        .findOne({ _id: tid, userId: uid, status: TransactionStatus.POSTED })
        .session(session)
        .exec();

      if (!tx) {
        throw new NotFoundException('Posted transaction not found');
      }

      if (tx.type === TransactionType.TRANSFER) {
        if (dto.walletId || dto.categoryId) {
          throw new BadRequestException('Cannot change walletId/categoryId on a transfer');
        }
        const nextAmount = dto.amount ? assertPositiveMinor(dto.amount) : tx.amountMinor;
        if (nextAmount !== tx.amountMinor && tx.transfer) {
          const delta = nextAmount - tx.amountMinor;
          const [fromWallet, toWallet] = await Promise.all([
            this.walletModel
              .findOne({ _id: tx.transfer.fromWalletId, userId: uid })
              .session(session)
              .exec(),
            this.walletModel
              .findOne({ _id: tx.transfer.toWalletId, userId: uid })
              .session(session)
              .exec(),
          ]);
          if (fromWallet) {
            fromWallet.balanceMinor = fromWallet.balanceMinor - delta;
            fromWallet.version += 1;
            await fromWallet.save({ session });
          }
          if (toWallet) {
            toWallet.balanceMinor = toWallet.balanceMinor + delta;
            toWallet.version += 1;
            await toWallet.save({ session });
          }
          tx.amountMinor = nextAmount;
        }
      } else {
        const nextAmount = dto.amount ? assertPositiveMinor(dto.amount) : tx.amountMinor;
        const nextWalletId = dto.walletId ? parseObjectId(dto.walletId, 'walletId') : tx.walletId;

        if (!nextWalletId) {
          throw new BadRequestException('Wallet is required');
        }

        const walletChanged = tx.walletId && !tx.walletId.equals(nextWalletId);
        const amountChanged = nextAmount !== tx.amountMinor;

        if (walletChanged || amountChanged) {
          if (tx.walletId) {
            const oldWallet = await this.walletModel
              .findOne({ _id: tx.walletId, userId: uid })
              .session(session)
              .exec();
            if (oldWallet) {
              const reversal =
                tx.type === TransactionType.INCOME ? -tx.amountMinor : tx.amountMinor;
              oldWallet.balanceMinor = oldWallet.balanceMinor + reversal;
              oldWallet.version += 1;
              await oldWallet.save({ session });
            }
          }

          const newWallet = await this.walletModel
            .findOne({ _id: nextWalletId, userId: uid, isArchived: false })
            .session(session)
            .exec();
          if (!newWallet) {
            throw new NotFoundException('Target wallet not found');
          }
          const apply = tx.type === TransactionType.INCOME ? nextAmount : -nextAmount;
          newWallet.balanceMinor = newWallet.balanceMinor + apply;
          newWallet.version += 1;
          await newWallet.save({ session });

          tx.walletId = newWallet._id;
          tx.amountMinor = nextAmount;
        }

        if (dto.categoryId !== undefined) {
          const cid = parseObjectId(dto.categoryId, 'categoryId');
          await this.categoriesService.findAccessibleCategory(cid, uid);
          tx.categoryId = cid;
        }
      }

      if (dto.description !== undefined) tx.description = dto.description.trim();
      if (dto.note !== undefined) tx.note = dto.note.trim();
      if (dto.transactionDate !== undefined) tx.transactionDate = new Date(dto.transactionDate);
      if (dto.tags !== undefined) tx.tags = dto.tags;
      tx.version += 1;

      await tx.save({ session });

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'TRANSACTION_UPDATE',
          entityType: 'TRANSACTION',
          entityId: tx._id,
          metadata: { amountMinor: tx.amountMinor.toString(), version: tx.version },
        },
        session,
      );

      return this.toResponse(tx);
    });
  }

  async voidTransaction(userId: string, transactionId: string): Promise<TransactionResponse> {
    const uid = parseObjectId(userId, 'userId');
    const tid = parseObjectId(transactionId, 'transactionId');

    return runInTransaction(this.connection, async (session) => {
      const tx = await this.transactionModel
        .findOne({ _id: tid, userId: uid, status: TransactionStatus.POSTED })
        .session(session)
        .exec();

      if (!tx) {
        throw new NotFoundException('Posted transaction not found');
      }

      if (tx.type === TransactionType.TRANSFER && tx.transfer) {
        const [fromWallet, toWallet] = await Promise.all([
          this.walletModel
            .findOne({ _id: tx.transfer.fromWalletId, userId: uid })
            .session(session)
            .exec(),
          this.walletModel
            .findOne({ _id: tx.transfer.toWalletId, userId: uid })
            .session(session)
            .exec(),
        ]);

        if (fromWallet) {
          fromWallet.balanceMinor = fromWallet.balanceMinor + tx.amountMinor;
          fromWallet.version += 1;
          await fromWallet.save({ session });
        }
        if (toWallet) {
          toWallet.balanceMinor = toWallet.balanceMinor - tx.amountMinor;
          toWallet.version += 1;
          await toWallet.save({ session });
        }
      } else if (tx.walletId) {
        const wallet = await this.walletModel
          .findOne({ _id: tx.walletId, userId: uid })
          .session(session)
          .exec();
        if (wallet) {
          const reversal = tx.type === TransactionType.INCOME ? -tx.amountMinor : tx.amountMinor;
          wallet.balanceMinor = wallet.balanceMinor + reversal;
          wallet.version += 1;
          await wallet.save({ session });
        }
      }

      tx.status = TransactionStatus.VOIDED;
      tx.version += 1;
      await tx.save({ session });

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'TRANSACTION_VOID',
          entityType: 'TRANSACTION',
          entityId: tx._id,
          metadata: { amountMinor: tx.amountMinor.toString() },
        },
        session,
      );

      return this.toResponse(tx);
    });
  }

  async exportCsv(userId: string): Promise<string> {
    const uid = parseObjectId(userId, 'userId');
    const docs = await this.transactionModel
      .find({ userId: uid, status: TransactionStatus.POSTED })
      .sort({ transactionDate: -1 })
      .limit(5000)
      .exec();

    const header = 'id,type,amountMinor,currency,description,transactionDate,status\n';
    const rows = docs
      .map(
        (tx) =>
          `"${tx._id.toString()}","${tx.type}","${tx.amountMinor.toString()}","${tx.currency}","${tx.description.replace(/"/g, '""')}","${tx.transactionDate.toISOString()}","${tx.status}"`,
      )
      .join('\n');

    return header + rows;
  }

  toResponse(doc: TransactionDocument): TransactionResponse {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      type: doc.type,
      amountMinor: doc.amountMinor.toString(),
      currency: doc.currency,
      categoryId: doc.categoryId ? doc.categoryId.toString() : null,
      walletId: doc.walletId ? doc.walletId.toString() : null,
      transfer: doc.transfer
        ? {
            fromWalletId: doc.transfer.fromWalletId.toString(),
            toWalletId: doc.transfer.toWalletId.toString(),
          }
        : null,
      description: doc.description,
      note: doc.note ?? null,
      transactionDate: doc.transactionDate.toISOString(),
      tags: doc.tags ?? [],
      billId: doc.billId ? doc.billId.toString() : null,
      recurringRuleId: doc.recurringRuleId ? doc.recurringRuleId.toString() : null,
      status: doc.status,
      clientMutationId: doc.clientMutationId ?? null,
      version: doc.version,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }
}
