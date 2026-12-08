import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BillsModule } from '../bills/bills.module';
import { BudgetsModule } from '../budgets/budgets.module';
import { CategoriesModule } from '../categories/categories.module';
import { SavingsModule } from '../savings/savings.module';
import { Transaction, TransactionSchema } from '../transactions/schemas/transaction.schema';
import { TransactionsModule } from '../transactions/transactions.module';
import { WalletsModule } from '../wallets/wallets.module';
import { SyncOperation, SyncOperationSchema } from './schemas/sync-operation.schema';
import { SyncController } from './sync.controller';
import { SyncService } from './sync.service';

@Module({
  imports: [
    TransactionsModule,
    WalletsModule,
    CategoriesModule,
    BudgetsModule,
    SavingsModule,
    BillsModule,
    MongooseModule.forFeature([
      { name: SyncOperation.name, schema: SyncOperationSchema },
      { name: Transaction.name, schema: TransactionSchema },
    ]),
  ],
  controllers: [SyncController],
  providers: [SyncService],
  exports: [SyncService, MongooseModule],
})
export class SyncModule {}
