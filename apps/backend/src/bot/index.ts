import { Telegraf, Context, Markup } from 'telegraf'; // Додав Markup
import { PrismaClient } from '@prisma/client';
import { setBot } from './bot-instance';
import * as dotenv from 'dotenv';
import { NotificationsService } from './notifications/notifications.service';

dotenv.config();

interface MyContext extends Context {
  startPayload?: string;
}

const prisma = new PrismaClient();
const notificationsService = new NotificationsService();

let bot: Telegraf<MyContext>;

// 1. Додаємо саму функцію клавіатури, яку TS не міг знайти
const getMainMenu = () => {
  return Markup.keyboard([
    ['Оновити хвости 🔄'],
    ['Мій профіль 👤', 'Допомога 💡'],
  ]).resize();
};

export const launchBot = () => {
  console.log('--- СПРОБА ЗАПУСКУ БОТА DIL-DO ---');
  const token = process.env.BOT_TOKEN;

  if (!token) {
    console.error('❌ ТОКЕНА НЕМАЄ');
    return;
  }

  bot = new Telegraf<MyContext>(token);
  setBot(bot);

  // ОБРОБКА СТАРТУ
  bot.start(async (ctx) => {
    const startPayload = ctx.startPayload;
    if (!startPayload) {
      await ctx.reply(
        'Привіт! Твій акаунт уже підключено. Користуйся меню:',
        getMainMenu(), // Тепер TS знає, що це таке
      );
      return;
    }

    try {
      const user = await prisma.user.findUnique({
        where: { telegramConnectCode: startPayload },
      });

      if (!user) {
        await ctx.reply('❌ Код недійсний або термін дії вичерпано.');
        return;
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          telegramId: BigInt(ctx.from?.id || 0),
          telegramConnectCode: null,
        },
      });

      const userData = user as unknown as {
        name?: string | null;
        firstName?: string | null;
      };
      const displayName = userData.name || userData.firstName || 'Студент';

      await ctx.reply(
        `⚡️ Успішно! Акаунт "${displayName}" підключено до DIL-DO.`,
        getMainMenu(), // Додаємо меню і сюди при успіху
      );
    } catch (error) {
      console.error('Помилка прив’язки:', error);
      await ctx.reply('Сталася помилка при спробі підключення.');
    }
  });

  // 2. ОБРОБКА КНОПКИ З МЕНЮ
  bot.hears('Оновити хвости 🔄', async (ctx) => {
    const telegramId = ctx.from.id.toString();

    // Перевірка на спам (метод має бути в NotificationsService)
    if (notificationsService.isSpamming(telegramId)) {
      return ctx.reply(
        '⏳ Не гвалтуй кнопку! Оновлювати можна раз на 30 секунд.',
      );
    }

    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });

    if (!user || !user.accessToken) {
      return ctx.reply('❌ Залогінься на сайті!');
    }

    await ctx.reply('🔄 Шуршу по Classroom...');
    await notificationsService.sendTasksUpdate(
      telegramId,
      user.accessToken,
      true,
    );
  });

  // Стара команда теж хай буде
  bot.command('tasks', async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });
    if (!user || !user.accessToken) return ctx.reply('Залогінься на сайті!');

    await notificationsService.sendTasksUpdate(
      telegramId,
      user.accessToken,
      true,
    );
  });

  void bot
    .launch({ dropPendingUpdates: true })
    .then(() => console.log('🤖 DIL-DO успішно запущений!'))
    .catch((err: unknown) => console.error('❌ Помилка старту бота:', err));
};
