import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { SavingsGoalStatus } from '../shared';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { assertPositiveMinor } from '../common/utils/money.util';
import { parseObjectId } from '../common/utils/object-id.util';
import { runInTransaction } from '../database/transaction.helper';
import { TransactionsService } from '../transactions/transactions.service';
import {
  CreateSavingsGoalDto,
  SavingsMovementDto,
  UpdateSavingsGoalDto,
} from './dto/savings.dto';
import {
  SavingsContribution,
  SavingsContributionDocument,
} from './schemas/savings-contribution.schema';
import { SavingsGoal, SavingsGoalDocument } from './schemas/savings-goal.schema';

export interface SavingsGoalResponse {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  targetAmountMinor: string;
  currentAmountMinor: string;
  targetDate: string | null;
  status: SavingsGoalStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class SavingsService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(SavingsGoal.name) private readonly goalModel: Model<SavingsGoalDocument>,
    @InjectModel(SavingsContribution.name)
    private readonly contributionModel: Model<SavingsContributionDocument>,
    private readonly transactionsService: TransactionsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async createGoal(userId: string, dto: CreateSavingsGoalDto): Promise<SavingsGoalResponse> {
    const uid = parseObjectId(userId, 'userId');
    const targetMinor = assertPositiveMinor(dto.targetAmount);

    const created = await this.goalModel.create({
      userId: uid,
      title: dto.title.trim(),
      description: dto.description?.trim() ?? null,
      targetAmountMinor: targetMinor,
      currentAmountMinor: 0n,
      targetDate: dto.targetDate ? new Date(dto.targetDate) : null,
      status: SavingsGoalStatus.ACTIVE,
      version: 1,
    });

    return this.toGoalResponse(created);
  }

  async listGoals(userId: string): Promise<SavingsGoalResponse[]> {
    const uid = parseObjectId(userId, 'userId');
    const docs = await this.goalModel.find({ userId: uid }).sort({ createdAt: -1 }).exec();
    return docs.map((d) => this.toGoalResponse(d));
  }

  async findGoal(userId: string, goalId: string): Promise<SavingsGoalResponse> {
    const uid = parseObjectId(userId, 'userId');
    const gid = parseObjectId(goalId, 'goalId');
    const goal = await this.goalModel.findOne({ _id: gid, userId: uid }).exec();
    if (!goal) {
      throw new NotFoundException('Savings goal not found');
    }
    return this.toGoalResponse(goal);
  }

  async updateGoal(
    userId: string,
    goalId: string,
    dto: UpdateSavingsGoalDto,
  ): Promise<SavingsGoalResponse> {
    const uid = parseObjectId(userId, 'userId');
    const gid = parseObjectId(goalId, 'goalId');
    const goal = await this.goalModel.findOne({ _id: gid, userId: uid }).exec();
    if (!goal) {
      throw new NotFoundException('Savings goal not found');
    }

    if (dto.title !== undefined) goal.title = dto.title.trim();
    if (dto.description !== undefined) goal.description = dto.description.trim();
    if (dto.targetAmount !== undefined) {
      goal.targetAmountMinor = assertPositiveMinor(dto.targetAmount);
    }
    if (dto.targetDate !== undefined) goal.targetDate = new Date(dto.targetDate);
    if (dto.status !== undefined) goal.status = dto.status;
    goal.version += 1;

    await goal.save();
    return this.toGoalResponse(goal);
  }

  /**
   * Represents savings contribution as an internal wallet transfer plus goal-contribution
   * record inside one ACID MongoDB transaction (PRD FR-07 & Section 5.3.G).
   */
  async addContribution(userId: string, goalId: string, dto: SavingsMovementDto) {
    const uid = parseObjectId(userId, 'userId');
    const gid = parseObjectId(goalId, 'goalId');
    const amountMinor = assertPositiveMinor(dto.amount);
    const movementDate = dto.date ?? new Date().toISOString();

    return runInTransaction(this.connection, async (session) => {
      const goal = await this.goalModel.findOne({ _id: gid, userId: uid }).session(session).exec();
      if (!goal) {
        throw new NotFoundException('Savings goal not found');
      }
      if (goal.status === SavingsGoalStatus.CANCELLED) {
        throw new BadRequestException('Cannot contribute to a cancelled goal');
      }

      const transferTx = await this.transactionsService.createTransfer(
        userId,
        {
          fromWalletId: dto.sourceWalletId,
          toWalletId: dto.destinationWalletId,
          amount: amountMinor.toString(),
          description: `Savings contribution: ${goal.title}`,
          transactionDate: movementDate,
        },
        session,
      );

      const [contribution] = await this.contributionModel.create(
        [
          {
            userId: uid,
            goalId: goal._id,
            amountMinor,
            sourceWalletId: parseObjectId(dto.sourceWalletId, 'sourceWalletId'),
            destinationWalletId: parseObjectId(dto.destinationWalletId, 'destinationWalletId'),
            transferTransactionId: new Types.ObjectId(transferTx.id),
            contributionDate: new Date(movementDate),
          },
        ],
        { session },
      );

      goal.currentAmountMinor = goal.currentAmountMinor + amountMinor;
      if (goal.currentAmountMinor >= goal.targetAmountMinor) {
        goal.status = SavingsGoalStatus.COMPLETED;
      }
      goal.version += 1;
      await goal.save({ session });

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'SAVINGS_CONTRIBUTION',
          entityType: 'SAVINGS_GOAL',
          entityId: goal._id,
          metadata: { amountMinor: amountMinor.toString(), contributionId: contribution._id.toString() },
        },
        session,
      );

      return {
        goal: this.toGoalResponse(goal),
        contributionId: contribution._id.toString(),
        transferTransactionId: transferTx.id,
      };
    });
  }

  async withdraw(userId: string, goalId: string, dto: SavingsMovementDto) {
    const uid = parseObjectId(userId, 'userId');
    const gid = parseObjectId(goalId, 'goalId');
    const amountMinor = assertPositiveMinor(dto.amount);
    const movementDate = dto.date ?? new Date().toISOString();

    return runInTransaction(this.connection, async (session) => {
      const goal = await this.goalModel.findOne({ _id: gid, userId: uid }).session(session).exec();
      if (!goal) {
        throw new NotFoundException('Savings goal not found');
      }
      if (goal.currentAmountMinor < amountMinor) {
        throw new BadRequestException('Withdrawal amount exceeds current saved amount');
      }

      const transferTx = await this.transactionsService.createTransfer(
        userId,
        {
          fromWalletId: dto.sourceWalletId,
          toWalletId: dto.destinationWalletId,
          amount: amountMinor.toString(),
          description: `Savings withdrawal: ${goal.title}`,
          transactionDate: movementDate,
        },
        session,
      );

      goal.currentAmountMinor = goal.currentAmountMinor - amountMinor;
      if (goal.status === SavingsGoalStatus.COMPLETED && goal.currentAmountMinor < goal.targetAmountMinor) {
        goal.status = SavingsGoalStatus.ACTIVE;
      }
      goal.version += 1;
      await goal.save({ session });

      await this.auditLogsService.record(
        {
          userId: uid,
          action: 'SAVINGS_WITHDRAWAL',
          entityType: 'SAVINGS_GOAL',
          entityId: goal._id,
          metadata: { amountMinor: amountMinor.toString(), transferTransactionId: transferTx.id },
        },
        session,
      );

      return {
        goal: this.toGoalResponse(goal),
        transferTransactionId: transferTx.id,
      };
    });
  }

  async listContributions(userId: string, goalId: string) {
    const uid = parseObjectId(userId, 'userId');
    const gid = parseObjectId(goalId, 'goalId');
    const docs = await this.contributionModel
      .find({ userId: uid, goalId: gid })
      .sort({ contributionDate: -1 })
      .exec();

    return docs.map((doc) => ({
      id: doc._id.toString(),
      goalId: doc.goalId.toString(),
      amountMinor: doc.amountMinor.toString(),
      sourceWalletId: doc.sourceWalletId.toString(),
      destinationWalletId: doc.destinationWalletId.toString(),
      transferTransactionId: doc.transferTransactionId.toString(),
      contributionDate: doc.contributionDate.toISOString(),
      createdAt: doc.createdAt.toISOString(),
    }));
  }

  toGoalResponse(doc: SavingsGoalDocument): SavingsGoalResponse {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      title: doc.title,
      description: doc.description ?? null,
      targetAmountMinor: doc.targetAmountMinor.toString(),
      currentAmountMinor: doc.currentAmountMinor.toString(),
      targetDate: doc.targetDate ? doc.targetDate.toISOString() : null,
      status: doc.status,
      version: doc.version,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }
}
