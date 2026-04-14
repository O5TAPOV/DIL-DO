import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';
import { join } from 'path';

// Завантажуємо .env з папки бекенду
dotenv.config({ path: join(__dirname, '../../.env') });

async function syncDatabases() {
  const prodUrl = process.env.PROD_DATABASE_URL;
  const devUrl = process.env.DEV_DATABASE_URL;

  if (!prodUrl || !devUrl) {
    console.error(
      '❌ Помилка: Вкажіть PROD_DATABASE_URL та DEV_DATABASE_URL у .env файлі.',
    );
    process.exit(1);
  }

  console.log('🔗 Підключення до систем...');

  const prodPrisma = new PrismaClient({
    datasources: { db: { url: prodUrl } },
  });

  const devPrisma = new PrismaClient({
    datasources: { db: { url: devUrl } },
  });

  try {
    console.log('📥 Отримую дані з Production (Railway)...');

    // Витягуємо дані з усіх таблиць
    const [users, broadcasts, courses, tasks, stickers, feedback] =
      await Promise.all([
        prodPrisma.user.findMany(),
        prodPrisma.broadcast.findMany(),
        prodPrisma.ignoredCourse.findMany(),
        prodPrisma.ignoredTask.findMany(),
        prodPrisma.sticker.findMany(),
        prodPrisma.feedback.findMany(),
      ]);

    console.log(
      `✅ Отримано: ${users.length} юзерів, ${broadcasts.length} розсилок.`,
    );

    console.log('🗑 Очищую Development базу (Supabase)...');
    // Очищаємо в зворотному порядку через залежності
    await devPrisma.feedback.deleteMany();
    await devPrisma.ignoredTask.deleteMany();
    await devPrisma.ignoredCourse.deleteMany();
    await devPrisma.broadcast.deleteMany();
    await devPrisma.user.deleteMany();
    await devPrisma.sticker.deleteMany();

    console.log('📤 Заливаю дані в Development базу...');

    // Заливаємо дані
    // Використовуємо цикли для безпеки (через BigInt та специфіку Prisma createMany)
    for (const user of users) {
      await devPrisma.user.create({ data: user });
    }

    if (broadcasts.length > 0) {
      await devPrisma.broadcast.createMany({ data: broadcasts });
    }

    if (courses.length > 0) {
      await devPrisma.ignoredCourse.createMany({ data: courses });
    }

    if (tasks.length > 0) {
      await devPrisma.ignoredTask.createMany({ data: tasks });
    }

    if (stickers.length > 0) {
      await devPrisma.sticker.createMany({ data: stickers });
    }

    if (feedback.length > 0) {
      await devPrisma.feedback.createMany({ data: feedback });
    }

    console.log('✨ СИНХРОНІЗАЦІЯ ЗАВЕРШЕНА УСПІШНО! ✨');
    console.log('Тепер ви можете працювати локально з реальними даними.');
  } catch (error) {
    console.error('❌ Помилка під час синхронізації:', error);
  } finally {
    await prodPrisma.$disconnect();
    await devPrisma.$disconnect();
  }
}

syncDatabases();
