import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TransactionsModule } from '../transactions/transactions.module';
import { Wallet, WalletSchema } from '../wallets/schemas/wallet.schema';
import { DebtsController } from './debts.controller';
import { DebtsService } from './debts.service';
import { DebtRepayment, DebtRepaymentSchema } from './schemas/debt-repayment.schema';
import { Debt, DebtSchema } from './schemas/debt.schema';

@Module({
  imports: [
    TransactionsModule,
    MongooseModule.forFeature([
      { name: Debt.name, schema: DebtSchema },
      { name: DebtRepayment.name, schema: DebtRepaymentSchema },
      { name: Wallet.name, schema: WalletSchema },
    ]),
  ],
  controllers: [DebtsController],
  providers: [DebtsService],
  exports: [DebtsService, MongooseModule],
})
export class DebtsModule {}
