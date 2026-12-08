import { ConfigService } from '@nestjs/config';
import { MongooseModuleOptions } from '@nestjs/mongoose';

export function createMongooseOptions(configService: ConfigService): MongooseModuleOptions {
  const uri = configService.get<string>('mongodbUri');
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required to connect to MongoDB Atlas.');
  }

  const nodeEnv = configService.get<string>('nodeEnv');
  const isServerless = Boolean(process.env.VERCEL);

  return {
    uri,
    autoIndex: nodeEnv !== 'production' && !isServerless,
    maxPoolSize: isServerless ? 10 : 25,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 30000,
    retryWrites: true,
    w: 'majority',
  };
}
