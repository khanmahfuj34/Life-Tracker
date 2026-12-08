import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { BillFrequency, BillStatus, TransactionType } from '../shared';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CategoriesService } from '../categories/categories.service';
import { assertPositiveMinor } from '../common/utils/money.util';
import { parseObjectId } from '../common/utils/object-id.util';
import { runInTransaction } from '../database/transaction.helper';
import { Transaction, TransactionDocument } from '../transactions/schemas/transaction.schema';
import { TransactionsService } from '../transactions/transactions.service';
import { CreateBillDto, PayBillDto, UpdateBillDto } from './dto/bill.dto';
import { Bill, BillDocument } from './schemas/bill.schema';

export interface BillResponse {
  id: string;
  userId: string;
  title: string;
  amountMinor: string;
  categoryId: string | null;
  walletId: string | null;
  frequency: BillFrequency;
  dueDate: string;
  nextDueDate: string | null;
  reminderDays: number[];
  status: BillStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class BillsService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Bill.name) private readonly billModel: Model<BillDocument>,
    @InjectModel(Transaction.name) private readonly transactionModel: Model<TransactionDocument>,
    private readonly categoriesService: CategoriesService,
    private readonly transactionsService: TransactionsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(userId: string, dto: CreateBillDto): Promise<BillResponse> {
    const uid = parseObjectId(userId, 'userId');
    const amountMinor = assertPositiveMinor(dto.amount);
    const dueDate = new Date(dto.dueDate);

    let categoryId: Types.ObjectId | null = null;
    if (dto.categoryId) {
      categoryId = parseObjectId(dto.categoryId, 'categoryId');
      await this.categoriesService.findAccessibleCategory(categoryId, uid);
    }

    const walletId = dto.walletId ? parseObjectId(dto.walletId, 'walletId') : null;

    const created = await this.billModel.create({
      userId: uid,
      title: dto.title.trim(),
      amountMinor,
      categoryId,
      walletId,
      frequency: dto.frequency,
      dueDate,
      nextDueDate: dueDate,
      reminderDays: dto.reminderDays ?? [3, 1, 0],
      status: BillStatus.ACTIVE,
      version: 1,
    });

    return this.toResponse(created);
  }

  async list(userId: string): Promise<BillResponse[]> {
    const uid = parseObjectId(userId, 'userId');
    const docs = await this.billModel.find({ userId: uid }).sort({ nextDueDate: 1 }).exec();
    return docs.map((d) => this.toResponse(d));
  }

  async listUpcoming(userId: string): Promise<BillResponse[]> {
    const uid = parseObjectId(userId, 'userId');
    const now = new Date();
    const docs = await this.billModel
      .find({
        userId: uid,
        status: BillStatus.ACTIVE,
        nextDueDate: { $gte: now },
      })
      .sort({ nextDueDate: 1 })
      .exec();
    return docs.map((d) => this.toResponse(d));
  }

  async listOverdue(userId: string): Promise<BillResponse[]> {
    const uid = parseObjectId(userId, 'userId');
    const now = new Date();
    const docs = await this.billModel
      .find({
        userId: uid,
        status: BillStatus.ACTIVE,
        nextDueDate: { $lt: now },
      })
      .sort({ nextDueDate: 1 })
      .exec();
    return docs.map((d) => this.toResponse(d));
  }

  async findById(userId: string, billId: string): Promise<BillResponse> {
    const uid = parseObjectId(userId, 'userId');
    const bid = parseObjectId(billId, 'billId');
    const doc = await this.billModel.findOne({ _id: bid, userId: uid }).exec();
    if (!doc) {
      throw new NotFoundException('Bill not found');
    }
    return this.toResponse(doc);
  }

  async update(userId: string, billId: string, dto: UpdateBillDto): Promise<BillResponse> {
    const uid = parseObjectId(userId, 'userId');
    const bid = parseObjectId(billId, 'billId');
    const doc = await this.billModel.findOne({ _id: bid, userId: uid }).exec();
    if (!doc) {
      throw new NotFoundException('Bill not found');
    }

    if (dto.title !== undefined) doc.title = dto.title.trim();
    if (dto.amount !== undefined) doc.amountMinor = assertPositiveMinor(dto.amount);
    if (dto.categoryId !== undefined) {
      const cid = parseObjectId(dto.categoryId, 'categoryId');
      await this.categoriesService.findAccessibleCategory(cid, uid);
      doc.categoryId = cid;
    }
    if (dto.walletId !== undefined) doc.walletId = parseObjectId(dto.walletId, 'walletId');
    if (dto.frequency !== undefined) doc.frequency = dto.frequency;
    if (dto.dueDate !== undefined) {
      doc.dueDate = new Date(dto.dueDate);
      doc.nextDueDate = new Date(dto.dueDate);
    }
    if (dto.status !== undefined) doc.status = dto.status;
    doc.version += 1;

    await doc.save();
    return this.toResponse(doc);
  }

  /**
   * Marks the current bill occurrence paid, creating exactly one linked EXPENSE transaction
   * inside a MongoDB transaction (PRD FR-09 & Section 11.5).
   */
  async payBill(userId: string, billId: string, dto: PayBillDto) {
    const uid = parseObjectId(userId, 'userId');
    const bid = parseObjectId(billId, 'billId');
    const paidAt = dto.paidAt ?? new Date().toISOString();

    return runInTransaction(this.connection, async (session) => {
      const bill = await this.billModel.findOne({ _id: bid, userId: uid }).session(session).exec();
      if (!bill) {
        throw new NotFoundException('Bill not found');
      }
      if (bill.status !== BillStatus.ACTIVE) {
        throw new BadRequestException('Only active bills can be paid');
      }

      const occurrenceDate = bill.nextDueDate ?? bill.dueDate;
      const occurrenceKey = `bill:${bill._id.toString()}:${occurrenceDate.toISOString().slice(0, 10)}`;

      const existingOccurrence = await this.transactionModel
        .findOne({ userId: uid, clientMutationId: occurrenceKey })
        .session(session)
        .exec();
      if (existingOccurrence) {
        throw new ConflictException('This bill occurrence has already been paid');
      }

      const transaction = await this.transactionsService.create(
        userId,
        {
          type: TransactionType.EXPENSE,
          amount: bill.amountMinor.toString(),
          walletId: dto.walletId,
          categoryId: bill.categoryId ? bill.categoryId.toString() : undefined,
          description: `Bill payment: ${bill.title}`,
          transactionDate: paidAt,
          clientMutationId: occurrenceKey,
        },
        session,
        { billId: bill._id },
      );

      if (bill.frequency === BillFrequency.ONCE) {
        bill.status = BillStatus.COMPLETED;
        bill.nextDueDate = null;
      } else {
        bill.nextDueDate = this.advanceDate(occurrenceDate, bill.frequency);
      }
      bill.version += 1;
      await bill.save({ session });

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'BILL_PAID',
          entityType: 'BILL',
          entityId: bill._id,
          metadata: { transactionId: transaction.id, occurrenceKey },
        },
        session,
      );

      return {
        bill: this.toResponse(bill),
        transaction,
      };
    });
  }

  private advanceDate(date: Date, frequency: BillFrequency): Date {
    const next = new Date(date.getTime());
    if (frequency === BillFrequency.DAILY) next.setUTCDate(next.getUTCDate() + 1);
    else if (frequency === BillFrequency.WEEKLY) next.setUTCDate(next.getUTCDate() + 7);
    else if (frequency === BillFrequency.MONTHLY) next.setUTCMonth(next.getUTCMonth() + 1);
    else if (frequency === BillFrequency.YEARLY) next.setUTCFullYear(next.getUTCFullYear() + 1);
    return next;
  }

  toResponse(doc: BillDocument): BillResponse {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      title: doc.title,
      amountMinor: doc.amountMinor.toString(),
      categoryId: doc.categoryId ? doc.categoryId.toString() : null,
      walletId: doc.walletId ? doc.walletId.toString() : null,
      frequency: doc.frequency,
      dueDate: doc.dueDate.toISOString(),
      nextDueDate: doc.nextDueDate ? doc.nextDueDate.toISOString() : null,
      reminderDays: doc.reminderDays,
      status: doc.status,
      version: doc.version,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }
}
