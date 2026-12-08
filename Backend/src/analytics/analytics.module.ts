import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BillsModule } from '../bills/bills.module';
import { BudgetsModule } from '../budgets/budgets.module';
import { Category, CategorySchema } from '../categories/schemas/category.schema';
import { SavingsModule } from '../savings/savings.module';
import { Transaction, TransactionSchema } from '../transactions/schemas/transaction.schema';
import { TransactionsModule } from '../transactions/transactions.module';
import { Wallet, WalletSchema } from '../wallets/schemas/wallet.schema';
import { AnalyticsService } from './analytics.service';
import { DashboardController } from './dashboard.controller';
import { ReportsController } from './reports.controller';

@Module({
  imports: [
    TransactionsModule,
    BudgetsModule,
    BillsModule,
    SavingsModule,
    MongooseModule.forFeature([
      { name: Transaction.name, schema: TransactionSchema },
      { name: Wallet.name, schema: WalletSchema },
      { name: Category.name, schema: CategorySchema },
    ]),
  ],
  controllers: [DashboardController, ReportsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
