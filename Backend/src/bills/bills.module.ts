import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CategoriesModule } from '../categories/categories.module';
import { Transaction, TransactionSchema } from '../transactions/schemas/transaction.schema';
import { TransactionsModule } from '../transactions/transactions.module';
import { BillsController } from './bills.controller';
import { BillsService } from './bills.service';
import { Bill, BillSchema } from './schemas/bill.schema';
import { RecurringRule, RecurringRuleSchema } from './schemas/recurring-rule.schema';

@Module({
  imports: [
    CategoriesModule,
    TransactionsModule,
    MongooseModule.forFeature([
      { name: Bill.name, schema: BillSchema },
      { name: RecurringRule.name, schema: RecurringRuleSchema },
      { name: Transaction.name, schema: TransactionSchema },
    ]),
  ],
  controllers: [BillsController],
  providers: [BillsService],
  exports: [BillsService, MongooseModule],
})
export class BillsModule {}
