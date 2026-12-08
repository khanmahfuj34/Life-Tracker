import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import {
  CreateSavingsGoalDto,
  SavingsMovementDto,
  UpdateSavingsGoalDto,
} from './dto/savings.dto';
import { SavingsService } from './savings.service';

@ApiTags('Savings')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('savings')
export class SavingsController {
  constructor(private readonly savingsService: SavingsService) {}

  @Post('goals')
  @ResponseMessage('Savings goal created successfully')
  @ApiOperation({ summary: 'Create a savings goal' })
  createGoal(@CurrentUser('userId') userId: string, @Body() dto: CreateSavingsGoalDto) {
    return this.savingsService.createGoal(userId, dto);
  }

  @Get('goals')
  @ResponseMessage('Savings goals retrieved successfully')
  @ApiOperation({ summary: 'List savings goals' })
  listGoals(@CurrentUser('userId') userId: string) {
    return this.savingsService.listGoals(userId);
  }

  @Get('goals/:id')
  @ResponseMessage('Savings goal retrieved successfully')
  @ApiOperation({ summary: 'Get savings goal details' })
  findGoal(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.savingsService.findGoal(userId, id);
  }

  @Patch('goals/:id')
  @ResponseMessage('Savings goal updated successfully')
  @ApiOperation({ summary: 'Update a savings goal' })
  updateGoal(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSavingsGoalDto,
  ) {
    return this.savingsService.updateGoal(userId, id, dto);
  }

  @Post('goals/:id/contributions')
  @ResponseMessage('Savings contribution recorded successfully')
  @ApiOperation({ summary: 'Contribute to a goal via atomic internal wallet transfer' })
  addContribution(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: SavingsMovementDto,
  ) {
    return this.savingsService.addContribution(userId, id, dto);
  }

  @Get('goals/:id/contributions')
  @ResponseMessage('Contribution history retrieved successfully')
  @ApiOperation({ summary: 'List contributions for a savings goal' })
  listContributions(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.savingsService.listContributions(userId, id);
  }

  @Post('goals/:id/withdrawals')
  @ResponseMessage('Savings withdrawal recorded successfully')
  @ApiOperation({ summary: 'Withdraw from a savings goal back to a spending wallet' })
  withdraw(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: SavingsMovementDto,
  ) {
    return this.savingsService.withdraw(userId, id, dto);
  }
}
