import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { launchBot } from './bot';
import { execSync } from 'child_process';

async function bootstrap() {
  // Auto-sync database scheme in case Railway ignores migrations
  try {
    const dbUrl = process.env.DATABASE_URL || '';
    console.log('🔄 Railway DB URL starts with:', dbUrl.substring(0, 30) + '...');
    console.log('🔄 Running database sync (npx prisma db push)...');
    execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit' });
    console.log('✅ Database sync completed!');
  } catch (error) {
    console.error('❌ Failed to run database sync at startup:', error);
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

  launchBot();
}
void bootstrap();
