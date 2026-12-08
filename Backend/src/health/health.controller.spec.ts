import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns ok when MongoDB connection is readyState=1', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: getConnectionToken(),
          useValue: { readyState: 1 },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn(() => 'test') },
        },
      ],
    }).compile();

    const controller = moduleRef.get(HealthController);
    const result = controller.getHealth();

    expect(result.status).toBe('ok');
    expect(result.api).toBe('ok');
    expect(result.service).toBe('life-tracker-api');
    expect(result.version).toBe('v1');
    expect(result.environment).toBe('test');
    expect(result.database.status).toBe('connected');
  });

  it('returns degraded when MongoDB is disconnected', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: getConnectionToken(),
          useValue: { readyState: 0 },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn(() => 'production') },
        },
      ],
    }).compile();

    const controller = moduleRef.get(HealthController);
    const result = controller.getHealth();

    expect(result.status).toBe('degraded');
    expect(result.api).toBe('ok');
    expect(result.environment).toBe('production');
    expect(result.database.status).toBe('disconnected');
  });
});
