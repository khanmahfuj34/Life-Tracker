import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, FilterQuery, Model, Types } from 'mongoose';
import { DebtStatus, DebtType, TransactionType } from '../shared';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { assertPositiveMinor, parseMinorUnits } from '../common/utils/money.util';
import { parseObjectId } from '../common/utils/object-id.util';
import { runInTransaction } from '../database/transaction.helper';
import { TransactionsService } from '../transactions/transactions.service';
import { Wallet, WalletDocument } from '../wallets/schemas/wallet.schema';
import { CreateDebtDto, RecordDebtRepaymentDto, UpdateDebtDto } from './dto/debt.dto';
import { DebtRepayment, DebtRepaymentDocument } from './schemas/debt-repayment.schema';
import { Debt, DebtDocument } from './schemas/debt.schema';

export interface DebtResponse {
  id: string;
  userId: string;
  type: DebtType;
  personName: string;
  contact: string | null;
  principalAmountMinor: string;
  outstandingAmountMinor: string;
  interestAmountMinor: string;
  dueDate: string | null;
  status: DebtStatus;
  description: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class DebtsService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Debt.name) private readonly debtModel: Model<DebtDocument>,
    @InjectModel(DebtRepayment.name)
    private readonly repaymentModel: Model<DebtRepaymentDocument>,
    @InjectModel(Wallet.name) private readonly walletModel: Model<WalletDocument>,
    private readonly transactionsService: TransactionsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(userId: string, dto: CreateDebtDto): Promise<DebtResponse> {
    const uid = parseObjectId(userId, 'userId');
    const principalMinor = assertPositiveMinor(dto.principalAmount);

    return runInTransaction(this.connection, async (session) => {
      if (dto.walletId) {
        const wid = parseObjectId(dto.walletId, 'walletId');
        const wallet = await this.walletModel
          .findOne({ _id: wid, userId: uid, isArchived: false })
          .session(session)
          .exec();
        if (!wallet) {
          throw new NotFoundException('Active wallet not found');
        }
        // Debt principal adjusts wallet balance directly without creating an ordinary income/expense entry.
        const delta = dto.type === DebtType.BORROWED ? principalMinor : -principalMinor;
        wallet.balanceMinor = wallet.balanceMinor + delta;
        wallet.version += 1;
        await wallet.save({ session });
      }

      const [created] = await this.debtModel.create(
        [
          {
            userId: uid,
            type: dto.type,
            personName: dto.personName.trim(),
            contact: dto.contact?.trim() ?? null,
            principalAmountMinor: principalMinor,
            outstandingAmountMinor: principalMinor,
            interestAmountMinor: 0n,
            dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
            status: DebtStatus.PENDING,
            description: dto.description?.trim() ?? null,
            version: 1,
          },
        ],
        { session },
      );

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'DEBT_CREATE',
          entityType: 'DEBT',
          entityId: created._id,
          metadata: { type: dto.type, principalAmountMinor: principalMinor.toString() },
        },
        session,
      );

      return this.toResponse(created);
    });
  }

  async list(userId: string, type?: DebtType, status?: DebtStatus): Promise<DebtResponse[]> {
    const uid = parseObjectId(userId, 'userId');
    const filter: FilterQuery<DebtDocument> = { userId: uid };
    if (type) filter.type = type;
    if (status) filter.status = status;

    const docs = await this.debtModel.find(filter).sort({ createdAt: -1 }).exec();
    return docs.map((doc) => this.toResponse(doc));
  }

  async findById(userId: string, debtId: string): Promise<DebtResponse> {
    const uid = parseObjectId(userId, 'userId');
    const did = parseObjectId(debtId, 'debtId');
    const debt = await this.debtModel.findOne({ _id: did, userId: uid }).exec();
    if (!debt) {
      throw new NotFoundException('Debt record not found');
    }
    return this.toResponse(debt);
  }

  async update(userId: string, debtId: string, dto: UpdateDebtDto): Promise<DebtResponse> {
    const uid = parseObjectId(userId, 'userId');
    const did = parseObjectId(debtId, 'debtId');
    const debt = await this.debtModel.findOne({ _id: did, userId: uid }).exec();
    if (!debt) {
      throw new NotFoundException('Debt record not found');
    }

    if (dto.personName !== undefined) debt.personName = dto.personName.trim();
    if (dto.contact !== undefined) debt.contact = dto.contact.trim();
    if (dto.dueDate !== undefined) debt.dueDate = new Date(dto.dueDate);
    if (dto.status !== undefined) debt.status = dto.status;
    if (dto.description !== undefined) debt.description = dto.description.trim();
    debt.version += 1;

    await debt.save();
    return this.toResponse(debt);
  }

  async summary(userId: string) {
    const uid = parseObjectId(userId, 'userId');
    const docs = await this.debtModel.find({ userId: uid }).exec();

    let totalBorrowedOutstandingMinor = 0n;
    let totalLentOutstandingMinor = 0n;
    let openBorrowedCount = 0;
    let openLentCount = 0;

    for (const debt of docs) {
      if (debt.status === DebtStatus.PAID) continue;
      if (debt.type === DebtType.BORROWED) {
        totalBorrowedOutstandingMinor += debt.outstandingAmountMinor;
        openBorrowedCount += 1;
      } else {
        totalLentOutstandingMinor += debt.outstandingAmountMinor;
        openLentCount += 1;
      }
    }

    return {
      totalBorrowedOutstandingMinor: totalBorrowedOutstandingMinor.toString(),
      totalLentOutstandingMinor: totalLentOutstandingMinor.toString(),
      openBorrowedCount,
      openLentCount,
    };
  }

  async recordRepayment(userId: string, debtId: string, dto: RecordDebtRepaymentDto) {
    const uid = parseObjectId(userId, 'userId');
    const did = parseObjectId(debtId, 'debtId');
    const wid = parseObjectId(dto.walletId, 'walletId');
    const principalPaidMinor = assertPositiveMinor(dto.principalPaid);
    const interestPaidMinor = dto.interestPaid ? parseMinorUnits(dto.interestPaid) : 0n;

    if (interestPaidMinor < 0n) {
      throw new BadRequestException('interestPaid cannot be negative');
    }

    const totalAmountMinor = principalPaidMinor + interestPaidMinor;
    const repaymentDate = dto.repaymentDate ? new Date(dto.repaymentDate) : new Date();

    return runInTransaction(this.connection, async (session) => {
      const debt = await this.debtModel.findOne({ _id: did, userId: uid }).session(session).exec();
      if (!debt) {
        throw new NotFoundException('Debt record not found');
      }
      if (principalPaidMinor > debt.outstandingAmountMinor) {
        throw new BadRequestException('Principal repayment exceeds outstanding debt balance');
      }

      const wallet = await this.walletModel
        .findOne({ _id: wid, userId: uid, isArchived: false })
        .session(session)
        .exec();
      if (!wallet) {
        throw new NotFoundException('Active wallet not found');
      }

      // Principal adjusts wallet without inflating income/expense; interest (if > 0) records as expense/income.
      const principalDelta =
        debt.type === DebtType.BORROWED ? -principalPaidMinor : principalPaidMinor;
      wallet.balanceMinor = wallet.balanceMinor + principalDelta;
      wallet.version += 1;
      await wallet.save({ session });

      let linkedTransactionId = new Types.ObjectId();
      if (interestPaidMinor > 0n) {
        const interestTx = await this.transactionsService.create(
          userId,
          {
            type:
              debt.type === DebtType.BORROWED
                ? TransactionType.EXPENSE
                : TransactionType.INCOME,
            amount: interestPaidMinor.toString(),
            walletId: wallet._id.toString(),
            description: `Debt interest (${debt.personName})`,
            transactionDate: repaymentDate.toISOString(),
          },
          session,
        );
        linkedTransactionId = new Types.ObjectId(interestTx.id);
      }

      debt.outstandingAmountMinor = debt.outstandingAmountMinor - principalPaidMinor;
      debt.interestAmountMinor = debt.interestAmountMinor + interestPaidMinor;
      debt.status = debt.outstandingAmountMinor === 0n ? DebtStatus.PAID : DebtStatus.PARTIAL;
      debt.version += 1;
      await debt.save({ session });

      const [repayment] = await this.repaymentModel.create(
        [
          {
            userId: uid,
            debtId: debt._id,
            amountMinor: totalAmountMinor,
            principalPaidMinor,
            interestPaidMinor,
            walletId: wallet._id,
            transactionId: linkedTransactionId,
            repaymentDate,
          },
        ],
        { session },
      );

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'DEBT_REPAYMENT',
          entityType: 'DEBT',
          entityId: debt._id,
          metadata: {
            principalPaidMinor: principalPaidMinor.toString(),
            interestPaidMinor: interestPaidMinor.toString(),
          },
        },
        session,
      );

      return {
        debt: this.toResponse(debt),
        repayment: {
          id: repayment._id.toString(),
          amountMinor: repayment.amountMinor.toString(),
          principalPaidMinor: repayment.principalPaidMinor.toString(),
          interestPaidMinor: repayment.interestPaidMinor.toString(),
          walletId: repayment.walletId.toString(),
          repaymentDate: repayment.repaymentDate.toISOString(),
        },
      };
    });
  }

  async listRepayments(userId: string, debtId: string) {
    const uid = parseObjectId(userId, 'userId');
    const did = parseObjectId(debtId, 'debtId');
    const docs = await this.repaymentModel
      .find({ userId: uid, debtId: did })
      .sort({ repaymentDate: -1 })
      .exec();

    return docs.map((doc) => ({
      id: doc._id.toString(),
      debtId: doc.debtId.toString(),
      amountMinor: doc.amountMinor.toString(),
      principalPaidMinor: doc.principalPaidMinor.toString(),
      interestPaidMinor: doc.interestPaidMinor.toString(),
      walletId: doc.walletId.toString(),
      repaymentDate: doc.repaymentDate.toISOString(),
      createdAt: doc.createdAt.toISOString(),
    }));
  }

  toResponse(doc: DebtDocument): DebtResponse {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      type: doc.type,
      personName: doc.personName,
      contact: doc.contact ?? null,
      principalAmountMinor: doc.principalAmountMinor.toString(),
      outstandingAmountMinor: doc.outstandingAmountMinor.toString(),
      interestAmountMinor: doc.interestAmountMinor.toString(),
      dueDate: doc.dueDate ? doc.dueDate.toISOString() : null,
      status: doc.status,
      description: doc.description ?? null,
      version: doc.version,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }
}
