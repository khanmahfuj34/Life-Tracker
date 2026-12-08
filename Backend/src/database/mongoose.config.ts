import { ConfigService } from '@nestjs/config';
import { MongooseModuleOptions } from '@nestjs/mongoose';

export function createMongooseOptions(configService: ConfigService): MongooseModuleOptions {
  const uri = configService.get<string>('mongodbUri');
  const nodeEnv = configService.get<string>('nodeEnv');

  return {
    uri,
    autoIndex: nodeEnv !== 'production',
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    retryWrites: true,
    w: 'majority',
  };
}
