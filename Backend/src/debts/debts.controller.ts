import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { DebtStatus, DebtType } from '../shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { DebtsService } from './debts.service';
import { CreateDebtDto, RecordDebtRepaymentDto, UpdateDebtDto } from './dto/debt.dto';

@ApiTags('Debts')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('debts')
export class DebtsController {
  constructor(private readonly debtsService: DebtsService) {}

  @Post()
  @ResponseMessage('Debt record created successfully')
  @ApiOperation({ summary: 'Create a borrowed or lent debt record' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateDebtDto) {
    return this.debtsService.create(userId, dto);
  }

  @Get()
  @ResponseMessage('Debts retrieved successfully')
  @ApiQuery({ name: 'type', enum: DebtType, required: false })
  @ApiQuery({ name: 'status', enum: DebtStatus, required: false })
  @ApiOperation({ summary: 'List debt records' })
  list(
    @CurrentUser('userId') userId: string,
    @Query('type') type?: DebtType,
    @Query('status') status?: DebtStatus,
  ) {
    return this.debtsService.list(userId, type, status);
  }

  @Get('summary')
  @ResponseMessage('Debt summary retrieved successfully')
  @ApiOperation({ summary: 'Get total borrowed and lent outstanding balances' })
  summary(@CurrentUser('userId') userId: string) {
    return this.debtsService.summary(userId);
  }

  @Get(':id')
  @ResponseMessage('Debt details retrieved')
  @ApiOperation({ summary: 'Get debt record by ID' })
  findById(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.debtsService.findById(userId, id);
  }

  @Patch(':id')
  @ResponseMessage('Debt record updated successfully')
  @ApiOperation({ summary: 'Update a debt record' })
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateDebtDto,
  ) {
    return this.debtsService.update(userId, id, dto);
  }

  @Post(':id/repayments')
  @ResponseMessage('Debt repayment recorded successfully')
  @ApiOperation({ summary: 'Record partial or full debt repayment (principal separated from interest)' })
  recordRepayment(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: RecordDebtRepaymentDto,
  ) {
    return this.debtsService.recordRepayment(userId, id, dto);
  }

  @Get(':id/repayments')
  @ResponseMessage('Debt repayment history retrieved')
  @ApiOperation({ summary: 'List repayments for a debt record' })
  listRepayments(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.debtsService.listRepayments(userId, id);
  }
}
