import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Connection } from 'mongoose';
import { API_VERSION, HealthCheckResponse } from '../shared';
import { Public } from '../common/decorators/public.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

const READY_STATE_MAP: Record<number, HealthCheckResponse['database']['status']> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Get()
  @ResponseMessage('Service health status')
  @ApiOperation({ summary: 'Check API and MongoDB health' })
  getHealth(): HealthCheckResponse {
    const dbStatus = READY_STATE_MAP[this.connection.readyState] ?? 'disconnected';
    const environment = this.configService.get<string>('nodeEnv') ?? 'development';

    return {
      status: dbStatus === 'connected' ? 'ok' : 'degraded',
      api: 'ok',
      service: 'life-tracker-api',
      version: API_VERSION,
      environment,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
      },
    };
  }
}
