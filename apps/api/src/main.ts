import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { loadEnv } from './shared/config/env';
import { configureApp } from './shared/http/configure-app';

async function bootstrap() {
  const env = loadEnv();
  const app = await NestFactory.create(AppModule);
  configureApp(app, env);
  await app.listen(env.apiPort);
}

void bootstrap();
