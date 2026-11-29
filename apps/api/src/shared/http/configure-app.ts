import { INestApplication, ValidationPipe } from '@nestjs/common';

import type { AppEnv } from '../config/env';
import { GlobalHttpExceptionFilter } from './http-exception.filter';

export function configureApp(app: INestApplication, env: AppEnv): void {
  app.enableCors({
    origin: env.webOrigin,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new GlobalHttpExceptionFilter());
}
