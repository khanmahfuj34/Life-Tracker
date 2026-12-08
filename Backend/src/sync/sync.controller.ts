import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequireVerifiedEmail } from '../common/decorators/require-verified-email.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { SyncPushDto } from './dto/sync.dto';
import { SyncService } from './sync.service';

@ApiTags('Offline Sync')
@ApiBearerAuth('access-token')
@RequireVerifiedEmail()
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('push')
  @ResponseMessage('Sync push processed')
  @ApiOperation({ summary: 'Push queued offline mutations idempotently' })
  push(@CurrentUser('userId') userId: string, @Body() dto: SyncPushDto) {
    return this.syncService.push(userId, dto);
  }

  @Get('pull')
  @ResponseMessage('Sync snapshot pulled')
  @ApiOperation({ summary: 'Pull server state for offline cache hydration' })
  pull(@CurrentUser('userId') userId: string) {
    return this.syncService.pull(userId);
  }

  @Get('status')
  @ResponseMessage('Sync status retrieved')
  @ApiOperation({ summary: 'Get user sync status' })
  status(@CurrentUser('userId') userId: string) {
    return this.syncService.status(userId);
  }
}
