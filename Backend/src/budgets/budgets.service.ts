import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import {
  BUDGET_ALERT_THRESHOLDS,
  BudgetPeriod,
  TransactionStatus,
  TransactionType,
} from '../shared';
import { CategoriesService } from '../categories/categories.service';
import { assertPositiveMinor, calculatePercentageBasisPoints } from '../common/utils/money.util';
import { parseObjectId } from '../common/utils/object-id.util';
import { Transaction, TransactionDocument } from '../transactions/schemas/transaction.schema';
import { CreateBudgetDto, UpdateBudgetDto } from './dto/budget.dto';
import { Budget, BudgetDocument } from './schemas/budget.schema';

export type BudgetAlertLevel = 'OK' | 'WARNING' | 'CRITICAL' | 'EXCEEDED';

export interface BudgetWithProgress {
  id: string;
  userId: string;
  name: string;
  categoryId: string | null;
  amountMinor: string;
  spentMinor: string;
  remainingMinor: string;
  usagePercent: number;
  alertLevel: BudgetAlertLevel;
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  alertThresholds: number[];
  isActive: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class BudgetsService {
  constructor(
    @InjectModel(Budget.name) private readonly budgetModel: Model<BudgetDocument>,
    @InjectModel(Transaction.name) private readonly transactionModel: Model<TransactionDocument>,
    private readonly categoriesService: CategoriesService,
  ) {}

  async create(userId: string, dto: CreateBudgetDto): Promise<BudgetWithProgress> {
    const uid = parseObjectId(userId, 'userId');
    const amountMinor = assertPositiveMinor(dto.amount);
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (endDate <= startDate) {
      throw new BadRequestException('endDate must be after startDate');
    }

    let categoryId: Types.ObjectId | null = null;
    if (dto.categoryId) {
      categoryId = parseObjectId(dto.categoryId, 'categoryId');
      await this.categoriesService.findAccessibleCategory(categoryId, uid);
    }

    const created = await this.budgetModel.create({
      userId: uid,
      name: dto.name.trim(),
      categoryId,
      amountMinor,
      period: dto.period,
      startDate,
      endDate,
      alertThresholds: dto.alertThresholds ?? [...BUDGET_ALERT_THRESHOLDS],
      isActive: true,
      version: 1,
    });

    return this.enrichWithProgress(created);
  }

  async list(userId: string): Promise<BudgetWithProgress[]> {
    const uid = parseObjectId(userId, 'userId');
    const docs = await this.budgetModel.find({ userId: uid }).sort({ startDate: -1 }).exec();
    return Promise.all(docs.map((doc) => this.enrichWithProgress(doc)));
  }

  async findById(userId: string, budgetId: string): Promise<BudgetWithProgress> {
    const uid = parseObjectId(userId, 'userId');
    const bid = parseObjectId(budgetId, 'budgetId');
    const doc = await this.budgetModel.findOne({ _id: bid, userId: uid }).exec();
    if (!doc) {
      throw new NotFoundException('Budget not found');
    }
    return this.enrichWithProgress(doc);
  }

  async update(
    userId: string,
    budgetId: string,
    dto: UpdateBudgetDto,
  ): Promise<BudgetWithProgress> {
    const uid = parseObjectId(userId, 'userId');
    const bid = parseObjectId(budgetId, 'budgetId');
    const doc = await this.budgetModel.findOne({ _id: bid, userId: uid }).exec();
    if (!doc) {
      throw new NotFoundException('Budget not found');
    }

    if (dto.name !== undefined) doc.name = dto.name.trim();
    if (dto.amount !== undefined) doc.amountMinor = assertPositiveMinor(dto.amount);
    if (dto.startDate !== undefined) doc.startDate = new Date(dto.startDate);
    if (dto.endDate !== undefined) doc.endDate = new Date(dto.endDate);
    if (dto.isActive !== undefined) doc.isActive = dto.isActive;
    doc.version += 1;

    await doc.save();
    return this.enrichWithProgress(doc);
  }

  async remove(userId: string, budgetId: string): Promise<void> {
    const uid = parseObjectId(userId, 'userId');
    const bid = parseObjectId(budgetId, 'budgetId');
    const result = await this.budgetModel.deleteOne({ _id: bid, userId: uid }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException('Budget not found');
    }
  }

  private async enrichWithProgress(doc: BudgetDocument): Promise<BudgetWithProgress> {
    const match: FilterQuery<TransactionDocument> = {
      userId: doc.userId,
      type: TransactionType.EXPENSE,
      status: TransactionStatus.POSTED,
      transactionDate: { $gte: doc.startDate, $lte: doc.endDate },
    };

    if (doc.categoryId) {
      match.categoryId = doc.categoryId;
    }

    const expenses = await this.transactionModel.find(match).select('amountMinor').exec();
    let spentMinor = 0n;
    for (const tx of expenses) {
      spentMinor += tx.amountMinor;
    }

    const remainingMinor = doc.amountMinor - spentMinor;
    const basisPoints = calculatePercentageBasisPoints(spentMinor, doc.amountMinor);
    const usagePercent = Math.round(basisPoints / 100);

    let alertLevel: BudgetAlertLevel = 'OK';
    if (usagePercent >= 100) alertLevel = 'EXCEEDED';
    else if (usagePercent >= 90) alertLevel = 'CRITICAL';
    else if (usagePercent >= 70) alertLevel = 'WARNING';

    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      name: doc.name,
      categoryId: doc.categoryId ? doc.categoryId.toString() : null,
      amountMinor: doc.amountMinor.toString(),
      spentMinor: spentMinor.toString(),
      remainingMinor: remainingMinor.toString(),
      usagePercent,
      alertLevel,
      period: doc.period,
      startDate: doc.startDate.toISOString(),
      endDate: doc.endDate.toISOString(),
      alertThresholds: doc.alertThresholds,
      isActive: doc.isActive,
      version: doc.version,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }
}
