import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { BudgetsService } from './budgets.service';
import { CreateBudgetDto, UpdateBudgetDto } from './dto/budget.dto';

@ApiTags('Budgets')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  @Post()
  @ResponseMessage('Budget created successfully')
  @ApiOperation({ summary: 'Create an overall or category budget' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateBudgetDto) {
    return this.budgetsService.create(userId, dto);
  }

  @Get()
  @ResponseMessage('Budgets retrieved successfully')
  @ApiOperation({ summary: 'List budgets with real-time expense utilization' })
  list(@CurrentUser('userId') userId: string) {
    return this.budgetsService.list(userId);
  }

  @Get(':id')
  @ResponseMessage('Budget retrieved successfully')
  @ApiOperation({ summary: 'Get budget details' })
  findById(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.budgetsService.findById(userId, id);
  }

  @Get(':id/progress')
  @ResponseMessage('Budget progress retrieved successfully')
  @ApiOperation({ summary: 'Get budget utilization and remaining amount' })
  getProgress(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.budgetsService.findById(userId, id);
  }

  @Patch(':id')
  @ResponseMessage('Budget updated successfully')
  @ApiOperation({ summary: 'Update a budget' })
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateBudgetDto,
  ) {
    return this.budgetsService.update(userId, id, dto);
  }

  @Delete(':id')
  @ResponseMessage('Budget deleted successfully')
  @ApiOperation({ summary: 'Delete a budget' })
  async remove(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    await this.budgetsService.remove(userId, id);
    return null;
  }
}
