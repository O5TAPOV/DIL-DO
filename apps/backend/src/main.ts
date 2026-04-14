import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { launchBot } from './bot';
import { prisma } from './prisma/prisma.client';

import { execSync } from 'child_process';

async function bootstrap() {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.RAILWAY_ENVIRONMENT
  ) {
    try {
      console.log(
        '🔄 Executing Prisma DB Push inside Runtime to enforce schema synchronization...',
      );
      execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit' });
    } catch (e) {
      console.error('❌ Failed to push schema dynamically:', e);
    }
  }

  const app = await NestFactory.create(AppModule);

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

  // Дозволяємо запити і з локалки (для тестів), і з твого нового домену Railway
  app.enableCors({
    origin: [
      'http://localhost:3000',
      frontendUrl, // Тепер домен фронта підтягнеться автоматично з Variables
      'https://dil-do.up.railway.app', // Твій основний домен
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
    allowedHeaders: 'Content-Type, Authorization',
  });

  // Railway сам підставить порт у process.env.PORT
  const port = process.env.PORT || 3001;

  // '0.0.0.0' — це обов'язково, щоб Railway бачив твій додаток
  await app.listen(port, '0.0.0.0');

  console.log(`🚀 Application is running on port: ${port}`);

  launchBot(app);
}
void bootstrap();
// restart
