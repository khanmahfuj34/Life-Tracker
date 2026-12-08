import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { AnalyticsService, PeriodFilter } from './analytics.service';

@ApiTags('Reports')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('reports')
export class ReportsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @ResponseMessage('Financial report overview retrieved')
  @ApiOperation({ summary: 'Get overall financial report summary' })
  overview(
    @CurrentUser('userId') userId: string,
    @Query('period') period?: PeriodFilter,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getSummary(userId, period, startDate, endDate);
  }

  @Get('income-expense')
  @ResponseMessage('Income vs expense report retrieved')
  @ApiOperation({ summary: 'Get income vs expense series' })
  incomeExpense(
    @CurrentUser('userId') userId: string,
    @Query('period') period?: PeriodFilter,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getCashFlow(userId, period, startDate, endDate);
  }

  @Get('category-expenses')
  @ResponseMessage('Category expenses report retrieved')
  @ApiOperation({ summary: 'Get category-wise expense report' })
  categoryExpenses(
    @CurrentUser('userId') userId: string,
    @Query('period') period?: PeriodFilter,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getCategoryBreakdown(userId, period, startDate, endDate);
  }

  @Get('wallets')
  @ResponseMessage('Wallet report retrieved')
  @ApiOperation({ summary: 'Get wallet balance breakdown' })
  wallets(@CurrentUser('userId') userId: string) {
    return this.analyticsService.getWalletReport(userId);
  }

  @Get('savings')
  @ResponseMessage('Savings report retrieved')
  @ApiOperation({ summary: 'Get savings goals report' })
  savings(@CurrentUser('userId') userId: string) {
    return this.analyticsService.getSavingsReport(userId);
  }
}
