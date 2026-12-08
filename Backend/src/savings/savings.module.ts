import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TransactionsModule } from '../transactions/transactions.module';
import { SavingsController } from './savings.controller';
import { SavingsService } from './savings.service';
import {
  SavingsContribution,
  SavingsContributionSchema,
} from './schemas/savings-contribution.schema';
import { SavingsGoal, SavingsGoalSchema } from './schemas/savings-goal.schema';

@Module({
  imports: [
    TransactionsModule,
    MongooseModule.forFeature([
      { name: SavingsGoal.name, schema: SavingsGoalSchema },
      { name: SavingsContribution.name, schema: SavingsContributionSchema },
    ]),
  ],
  controllers: [SavingsController],
  providers: [SavingsService],
  exports: [SavingsService, MongooseModule],
})
export class SavingsModule {}
