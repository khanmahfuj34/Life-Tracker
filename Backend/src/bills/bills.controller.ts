import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { BillsService } from './bills.service';
import { CreateBillDto, PayBillDto, UpdateBillDto } from './dto/bill.dto';

@ApiTags('Bills')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('bills')
export class BillsController {
  constructor(private readonly billsService: BillsService) {}

  @Post()
  @ResponseMessage('Bill created successfully')
  @ApiOperation({ summary: 'Create a bill or subscription' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateBillDto) {
    return this.billsService.create(userId, dto);
  }

  @Get()
  @ResponseMessage('Bills retrieved successfully')
  @ApiOperation({ summary: 'List all bills' })
  list(@CurrentUser('userId') userId: string) {
    return this.billsService.list(userId);
  }

  @Get('upcoming')
  @ResponseMessage('Upcoming bills retrieved successfully')
  @ApiOperation({ summary: 'List upcoming active bills' })
  listUpcoming(@CurrentUser('userId') userId: string) {
    return this.billsService.listUpcoming(userId);
  }

  @Get('overdue')
  @ResponseMessage('Overdue bills retrieved successfully')
  @ApiOperation({ summary: 'List overdue active bills' })
  listOverdue(@CurrentUser('userId') userId: string) {
    return this.billsService.listOverdue(userId);
  }

  @Get(':id')
  @ResponseMessage('Bill details retrieved')
  @ApiOperation({ summary: 'Get bill by ID' })
  findById(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.billsService.findById(userId, id);
  }

  @Patch(':id')
  @ResponseMessage('Bill updated successfully')
  @ApiOperation({ summary: 'Update a bill' })
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateBillDto,
  ) {
    return this.billsService.update(userId, id, dto);
  }

  @Post(':id/payments')
  @ResponseMessage('Bill paid successfully')
  @ApiOperation({ summary: 'Pay a bill occurrence (creates one linked expense transaction)' })
  payBill(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: PayBillDto,
  ) {
    return this.billsService.payBill(userId, id, dto);
  }
}
