import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import {
  CreateTransactionDto,
  CreateTransferDto,
  ListTransactionsQueryDto,
  UpdateTransactionDto,
} from './dto/transaction.dto';
import { TransactionsService } from './transactions.service';

@ApiTags('Transactions')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  @ResponseMessage('Transaction created successfully')
  @ApiOperation({ summary: 'Create an income or expense transaction atomically' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateTransactionDto) {
    return this.transactionsService.create(userId, dto);
  }

  @Post('transfer')
  @ResponseMessage('Transfer completed successfully')
  @ApiOperation({ summary: 'Transfer funds between two wallets atomically' })
  createTransfer(@CurrentUser('userId') userId: string, @Body() dto: CreateTransferDto) {
    return this.transactionsService.createTransfer(userId, dto);
  }

  @Get()
  @ResponseMessage('Transactions retrieved successfully')
  @ApiOperation({ summary: 'List paginated transactions with filters' })
  list(@CurrentUser('userId') userId: string, @Query() query: ListTransactionsQueryDto) {
    return this.transactionsService.list(userId, query);
  }

  @Get('export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export posted transactions as CSV' })
  async exportCsv(@CurrentUser('userId') userId: string, @Res() res: Response): Promise<void> {
    const csv = await this.transactionsService.exportCsv(userId);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="life-tracker-transactions-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  }

  @Get(':id')
  @ResponseMessage('Transaction details retrieved')
  @ApiOperation({ summary: 'Get transaction by ID' })
  findById(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.transactionsService.findById(userId, id);
  }

  @Patch(':id')
  @ResponseMessage('Transaction updated successfully')
  @ApiOperation({ summary: 'Update a posted transaction and adjust wallet balances atomically' })
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(userId, id, dto);
  }

  @Delete(':id')
  @ResponseMessage('Transaction voided successfully')
  @ApiOperation({ summary: 'Void a transaction and reverse its wallet balance effect' })
  voidTransaction(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.transactionsService.voidTransaction(userId, id);
  }
}
