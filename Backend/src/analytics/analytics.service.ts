import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TransactionStatus, TransactionType } from '../shared';
import { BillsService } from '../bills/bills.service';
import { BudgetsService } from '../budgets/budgets.service';
import { Category, CategoryDocument } from '../categories/schemas/category.schema';
import { parseObjectId } from '../common/utils/object-id.util';
import { SavingsService } from '../savings/savings.service';
import { Transaction, TransactionDocument } from '../transactions/schemas/transaction.schema';
import { TransactionsService } from '../transactions/transactions.service';
import { Wallet, WalletDocument } from '../wallets/schemas/wallet.schema';

export type PeriodFilter = 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_YEAR';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Transaction.name) private readonly transactionModel: Model<TransactionDocument>,
    @InjectModel(Wallet.name) private readonly walletModel: Model<WalletDocument>,
    @InjectModel(Category.name) private readonly categoryModel: Model<CategoryDocument>,
    private readonly transactionsService: TransactionsService,
    private readonly budgetsService: BudgetsService,
    private readonly billsService: BillsService,
    private readonly savingsService: SavingsService,
  ) {}

  resolveDateRange(
    period?: PeriodFilter,
    startDate?: string,
    endDate?: string,
  ): { start: Date; end: Date } {
    if (startDate && endDate) {
      return { start: new Date(startDate), end: new Date(endDate) };
    }

    const now = new Date();
    const start = new Date(now);
    const end = new Date(now);

    if (period === 'TODAY') {
      start.setUTCHours(0, 0, 0, 0);
      end.setUTCHours(23, 59, 59, 999);
    } else if (period === 'THIS_WEEK') {
      const day = now.getUTCDay();
      start.setUTCDate(now.getUTCDate() - day);
      start.setUTCHours(0, 0, 0, 0);
      end.setUTCHours(23, 59, 59, 999);
    } else if (period === 'LAST_MONTH') {
      start.setUTCMonth(now.getUTCMonth() - 1, 1);
      start.setUTCHours(0, 0, 0, 0);
      end.setUTCDate(0);
      end.setUTCHours(23, 59, 59, 999);
    } else if (period === 'THIS_YEAR') {
      start.setUTCMonth(0, 1);
      start.setUTCHours(0, 0, 0, 0);
      end.setUTCMonth(11, 31);
      end.setUTCHours(23, 59, 59, 999);
    } else {
      // THIS_MONTH default
      start.setUTCDate(1);
      start.setUTCHours(0, 0, 0, 0);
      end.setUTCMonth(now.getUTCMonth() + 1, 0);
      end.setUTCHours(23, 59, 59, 999);
    }

    return { start, end };
  }

  async getSummary(userId: string, period?: PeriodFilter, startDate?: string, endDate?: string) {
    const uid = parseObjectId(userId, 'userId');
    const { start, end } = this.resolveDateRange(period, startDate, endDate);

    const [wallets, periodTx] = await Promise.all([
      this.walletModel.find({ userId: uid, isArchived: false }).exec(),
      this.transactionModel
        .find({
          userId: uid,
          status: TransactionStatus.POSTED,
          type: { $in: [TransactionType.INCOME, TransactionType.EXPENSE] },
          transactionDate: { $gte: start, $lte: end },
        })
        .select('type amountMinor')
        .exec(),
    ]);

    let totalBalanceMinor = 0n;
    for (const wallet of wallets) {
      totalBalanceMinor += wallet.balanceMinor;
    }

    let incomeMinor = 0n;
    let expenseMinor = 0n;
    for (const tx of periodTx) {
      if (tx.type === TransactionType.INCOME) incomeMinor += tx.amountMinor;
      else if (tx.type === TransactionType.EXPENSE) expenseMinor += tx.amountMinor;
    }

    return {
      totalBalanceMinor: totalBalanceMinor.toString(),
      activeWalletCount: wallets.length,
      incomeMinor: incomeMinor.toString(),
      expenseMinor: expenseMinor.toString(),
      netSavingsMinor: (incomeMinor - expenseMinor).toString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
    };
  }

  async getCashFlow(userId: string, period?: PeriodFilter, startDate?: string, endDate?: string) {
    const uid = parseObjectId(userId, 'userId');
    const { start, end } = this.resolveDateRange(period, startDate, endDate);

    const txs = await this.transactionModel
      .find({
        userId: uid,
        status: TransactionStatus.POSTED,
        type: { $in: [TransactionType.INCOME, TransactionType.EXPENSE] },
        transactionDate: { $gte: start, $lte: end },
      })
      .sort({ transactionDate: 1 })
      .select('type amountMinor transactionDate')
      .exec();

    const buckets = new Map<string, { incomeMinor: bigint; expenseMinor: bigint }>();
    for (const tx of txs) {
      const label = tx.transactionDate.toISOString().slice(0, 10);
      const entry = buckets.get(label) ?? { incomeMinor: 0n, expenseMinor: 0n };
      if (tx.type === TransactionType.INCOME) entry.incomeMinor += tx.amountMinor;
      else entry.expenseMinor += tx.amountMinor;
      buckets.set(label, entry);
    }

    return Array.from(buckets.entries()).map(([label, vals]) => ({
      label,
      incomeMinor: vals.incomeMinor.toString(),
      expenseMinor: vals.expenseMinor.toString(),
    }));
  }

  async getCategoryBreakdown(
    userId: string,
    period?: PeriodFilter,
    startDate?: string,
    endDate?: string,
  ) {
    const uid = parseObjectId(userId, 'userId');
    const { start, end } = this.resolveDateRange(period, startDate, endDate);

    const [txs, categories] = await Promise.all([
      this.transactionModel
        .find({
          userId: uid,
          status: TransactionStatus.POSTED,
          type: TransactionType.EXPENSE,
          transactionDate: { $gte: start, $lte: end },
        })
        .select('categoryId amountMinor')
        .exec(),
      this.categoryModel
        .find({ $or: [{ userId: null, isDefault: true }, { userId: uid }] })
        .exec(),
    ]);

    const categoryMap = new Map(categories.map((c) => [c._id.toString(), c]));
    const totals = new Map<string, bigint>();

    for (const tx of txs) {
      const key = tx.categoryId ? tx.categoryId.toString() : 'uncategorized';
      totals.set(key, (totals.get(key) ?? 0n) + tx.amountMinor);
    }

    return Array.from(totals.entries()).map(([key, totalMinor]) => {
      const cat = categoryMap.get(key);
      return {
        categoryId: key === 'uncategorized' ? null : key,
        name: cat?.name ?? 'Uncategorized',
        color: cat?.color ?? '#64748b',
        amountMinor: totalMinor.toString(),
      };
    });
  }

  async getRecentTransactions(userId: string) {
    const result = await this.transactionsService.list(userId, { page: 1, limit: 8 });
    return result.items;
  }

  async getUpcomingBills(userId: string) {
    return this.billsService.listUpcoming(userId);
  }

  async getBudgetOverview(userId: string) {
    return this.budgetsService.list(userId);
  }

  async getWalletReport(userId: string) {
    const uid = parseObjectId(userId, 'userId');
    const wallets = await this.walletModel.find({ userId: uid }).exec();
    return wallets.map((w) => ({
      id: w._id.toString(),
      name: w.name,
      type: w.type,
      balanceMinor: w.balanceMinor.toString(),
      openingBalanceMinor: w.openingBalanceMinor.toString(),
      isArchived: w.isArchived,
    }));
  }

  async getSavingsReport(userId: string) {
    return this.savingsService.listGoals(userId);
  }
}
