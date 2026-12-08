import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { AnalyticsService, PeriodFilter } from './analytics.service';

@ApiTags('Dashboard')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('summary')
  @ResponseMessage('Dashboard summary retrieved')
  @ApiQuery({
    name: 'period',
    enum: ['TODAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR'],
    required: false,
  })
  @ApiOperation({ summary: 'Get total balance, income, expense, and net savings summary' })
  summary(
    @CurrentUser('userId') userId: string,
    @Query('period') period?: PeriodFilter,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getSummary(userId, period, startDate, endDate);
  }

  @Get('cash-flow')
  @ResponseMessage('Cash flow retrieved')
  @ApiOperation({ summary: 'Get daily income vs expense cash flow series' })
  cashFlow(
    @CurrentUser('userId') userId: string,
    @Query('period') period?: PeriodFilter,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getCashFlow(userId, period, startDate, endDate);
  }

  @Get('category-breakdown')
  @ResponseMessage('Category breakdown retrieved')
  @ApiOperation({ summary: 'Get expense totals grouped by category' })
  categoryBreakdown(
    @CurrentUser('userId') userId: string,
    @Query('period') period?: PeriodFilter,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getCategoryBreakdown(userId, period, startDate, endDate);
  }

  @Get('recent-transactions')
  @ResponseMessage('Recent transactions retrieved')
  @ApiOperation({ summary: 'Get recent posted transactions' })
  recentTransactions(@CurrentUser('userId') userId: string) {
    return this.analyticsService.getRecentTransactions(userId);
  }

  @Get('upcoming-bills')
  @ResponseMessage('Upcoming bills retrieved')
  @ApiOperation({ summary: 'Get upcoming active bills' })
  upcomingBills(@CurrentUser('userId') userId: string) {
    return this.analyticsService.getUpcomingBills(userId);
  }

  @Get('budget-overview')
  @ResponseMessage('Budget overview retrieved')
  @ApiOperation({ summary: 'Get active budget progress overview' })
  budgetOverview(@CurrentUser('userId') userId: string) {
    return this.analyticsService.getBudgetOverview(userId);
  }
}
