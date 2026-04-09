import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { launchBot } from './bot';
import { prisma } from './prisma/prisma.client';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // План Б: Якщо міграція не спрацювала, примусово створюємо таблицю через Raw SQL
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "IgnoredCourse" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "courseId" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "IgnoredCourse_pkey" PRIMARY KEY ("id")
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IgnoredCourse_userId_courseId_key" ON "IgnoredCourse"("userId", "courseId");
    `);

    // Додаємо колонку фідбеку, якщо її немає
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastFeedbackAt" TIMESTAMP(3);
    `);

    // Створюємо таблицю фідбеків
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Feedback" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "text" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "Feedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
      );
    `);

    // Додаємо налаштування дайджесту новин, якщо немає
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "wantsUpdateDigest" BOOLEAN NOT NULL DEFAULT true;
    `);

    // Створюємо таблицю розсилок
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Broadcast" (
        "id" TEXT NOT NULL,
        "content" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'DRAFT',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "remindAt" TIMESTAMP(3),
        CONSTRAINT "Broadcast_pkey" PRIMARY KEY ("id")
      );
    `);

    // Додаємо колонку нагадування, якщо її немає (для існуючих таблиць)
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Broadcast" ADD COLUMN IF NOT EXISTS "remindAt" TIMESTAMP(3);
    `);

    console.log('✅ Checked/Created IgnoredCourse, Feedback & Broadcast via Raw SQL');
  } catch (err) {
    console.error('❌ DB Fallback Check failed:', err);
  }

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
