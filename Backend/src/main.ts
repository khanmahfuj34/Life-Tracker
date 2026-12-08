import { ConfigService } from '@nestjs/config';
import { createConfiguredApp } from './app.factory';

async function bootstrap(): Promise<void> {
  const app = await createConfiguredApp();
  const configService = app.get(ConfigService);
  const port = configService.get<number>('port') ?? 5000;
  await app.listen(port);
}

void bootstrap();
