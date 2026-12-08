import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { CreateTransferDto, ListTransactionsQueryDto } from '../transactions/dto/transaction.dto';
import { TransactionsService } from '../transactions/transactions.service';
import { ArchiveWalletDto, CreateWalletDto, UpdateWalletDto } from './dto/wallet.dto';
import { WalletsService } from './wallets.service';

@ApiTags('Wallets')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('wallets')
export class WalletsController {
  constructor(
    private readonly walletsService: WalletsService,
    private readonly transactionsService: TransactionsService,
  ) {}

  @Post()
  @ResponseMessage('Wallet created successfully')
  @ApiOperation({ summary: 'Create a new wallet' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateWalletDto) {
    return this.walletsService.create(userId, dto);
  }

  @Get()
  @ResponseMessage('Wallets retrieved successfully')
  @ApiQuery({ name: 'includeArchived', type: Boolean, required: false })
  @ApiOperation({ summary: 'List user wallets and total active BDT balance' })
  list(
    @CurrentUser('userId') userId: string,
    @Query('includeArchived') includeArchived?: string,
  ) {
    return this.walletsService.list(userId, includeArchived === 'true');
  }

  @Post('transfer')
  @ResponseMessage('Transfer completed successfully')
  @ApiOperation({ summary: 'Transfer money between two wallets' })
  transfer(@CurrentUser('userId') userId: string, @Body() dto: CreateTransferDto) {
    return this.transactionsService.createTransfer(userId, dto);
  }

  @Get(':id')
  @ResponseMessage('Wallet details retrieved')
  @ApiOperation({ summary: 'Get wallet details by ID' })
  findById(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.walletsService.findById(userId, id);
  }

  @Patch(':id')
  @ResponseMessage('Wallet updated successfully')
  @ApiOperation({ summary: 'Update wallet metadata (name, type, color, icon)' })
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateWalletDto,
  ) {
    return this.walletsService.update(userId, id, dto);
  }

  @Patch(':id/archive')
  @ResponseMessage('Wallet archive status updated')
  @ApiOperation({ summary: 'Archive or unarchive a wallet' })
  archive(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: ArchiveWalletDto,
  ) {
    return this.walletsService.setArchived(userId, id, dto);
  }

  @Get(':id/transactions')
  @ResponseMessage('Wallet transaction history retrieved')
  @ApiOperation({ summary: 'List transactions belonging to a wallet' })
  async getWalletTransactions(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Query() query: ListTransactionsQueryDto,
  ) {
    await this.walletsService.findById(userId, id);
    return this.transactionsService.list(userId, { ...query, walletId: id });
  }
}
