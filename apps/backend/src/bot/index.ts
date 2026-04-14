import { Telegraf, Context, session, Scenes } from 'telegraf';
import { INestApplication } from '@nestjs/common';
import { setBot } from './bot-instance';
import { registerHandlers, mainKeyboard } from './command';
import * as dotenv from 'dotenv';
import { prisma } from '../prisma/prisma.client';
import { canvasConnectScene } from './scenes/canvas-connect.scene';

dotenv.config();

let bot: Telegraf<Context>;

export const launchBot = (app: INestApplication) => {
  const token = process.env.BOT_TOKEN;
  if (!token) {
    console.error('❌ BOT_TOKEN не знайдено в змінних оточення!');
    return;
  }

  bot = new Telegraf<Context>(token);
  setBot(bot);

  // Додаємо підтримку сесій (in-memory)
  bot.use(session());

  // Налаштування Stage (для сцен)
  const stage = new Scenes.Stage<Scenes.SceneContext>([canvasConnectScene]);
  bot.use(stage.middleware() as any);

  // Мідлвар для логування (корисно для відладки в Railway)
  bot.use(async (ctx, next) => {
    const chat = ctx.chat;
    const user = ctx.from;
    const chatType = chat?.type;
    const chatId = chat?.id;

    const userName =
      user?.username ||
      `${user?.first_name || ''} ${user?.last_name || ''}`.trim() ||
      'ID: ' + user?.id;

    console.log(
      `\n--- [${new Date().toLocaleTimeString('uk-UA')}] UPDATE FROM: ${userName} ---`,
    );
    console.log('Тип апдейту:', ctx.updateType);

    if (ctx.updateType === 'callback_query') {
      // @ts-expect-error callbackQuery might not have data in some types
      console.log('🔘 Натиснута кнопка:', ctx.callbackQuery.data);
    } else if (ctx.message && 'text' in ctx.message) {
      console.log('💬 Текст повідомлення:', `"${ctx.message.text}"`);
    }

    const start = Date.now();
    await next();
    console.log(`✅ Оброблено за ${Date.now() - start}ms`);
  });

  // Отримуємо сервіси з контейнера NestJS
  const {
    NotificationsService,
  } = require('./notifications/notifications.service');
  const notificationsService = app.get(NotificationsService);
  const { BroadcastService } = require('./broadcast.service');
  const broadcastService = new BroadcastService(); // Можна теж через app.get, якщо він зареєстрований

  // Реєструємо всі обробники з command.ts
  registerHandlers(bot, notificationsService, broadcastService);

  // Реєструємо обробники для стікерів
  const { registerStickerHandlers } = require('./sticker-logic');
  registerStickerHandlers(bot);

  // Головна команда старт
  bot.start(async (ctx) => {
    const payload = ctx.payload; // Отримуємо код d422f7...
    const telegramId = ctx.from.id.toString();

    if (payload) {
      try {
        // Шукаємо юзера за кодом
        const user = await prisma.user.findFirst({
          where: { telegramConnectCode: payload },
        });

        if (user) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              telegramId: BigInt(telegramId),
              telegramConnectCode: null, // Очищаємо код після використання
            },
          });

          return await ctx.reply(
            '✅ Твій Telegram успішно привʼязано до акаунта DIL-DO!',
            mainKeyboard(),
          );
        } else {
          return await ctx.reply(
            '❌ Посилання застаріло або недійсне.',
            mainKeyboard(),
          );
        }
      } catch (error) {
        console.error('Помилка Prisma:', error);
        return await ctx.reply('⚠️ Помилка бази даних.', mainKeyboard());
      }
    }

    // Якщо коду немає — просто вітаємо
    await ctx.reply(
      '🎓 **Привіт! Я — твій DIL-DO помічник!**\n\n' +
        'Моя головна задача — нагадувати тобі про всі дедлайни в Classroom та контролювати успішність, щоб ти міг спокійно спати!\n\n' +
        '🔹 Використовуй меню нижче для управління своїм профілем та оновлення статусів.\n' +
        '🔹 Якщо ти тут вперше — зайди на сайт DIL-DO і підключи бота через свій дашборд!',
      {
        parse_mode: 'Markdown',
        ...mainKeyboard(),
      },
    );
  });

  // Якщо юзер пише щось, що ми не обробили в registerHandlers — нагадуємо про кнопки
  bot.on('text', async (ctx) => {
    const session = (ctx as any).session || {};

    if (session.waitingForFeedback) {
      const telegramId = ctx.from.id.toString();
      const text = ctx.message.text;

      try {
        const user = await prisma.user.findFirst({
          where: { telegramId: BigInt(telegramId) },
        });

        if (user) {
          // Зберігаємо в базу
          await prisma.feedback.create({
            data: {
              userId: user.id,
              text,
            },
          });

          // Пересилаємо адміну/в чат
          const feedbackChatId = process.env.FEEDBACK_CHAT_ID;
          if (feedbackChatId) {
            const info =
              `💡 **Нова пропозиція!**\n\n` +
              `👤 Від: ${user.name || 'Анонім'} (@${ctx.from.username || '-'}) \n` +
              `📝 Текст: ${text}`;
            await ctx.telegram.sendMessage(feedbackChatId, info);
          }

          session.waitingForFeedback = false;
          return await ctx.reply(
            '✅ Дякуємо! Ваша ідея передана розробнику. Ми обовʼязково її розглянемо!',
            mainKeyboard(),
          );
        }
      } catch (error) {
        console.error('Помилка фідбеку:', error);
        return await ctx.reply('⚠️ Помилка при відправці. Спробуй пізніше.');
      }
    }

    await ctx.reply('Скористайся кнопками меню: 👇', mainKeyboard());
  });

  // Запуск бота
  void bot
    .launch({ dropPendingUpdates: true })
    .then(() => console.log('🤖 DIL-DO успішно запущений!'))
    .catch((err) => {
      console.error('❌ Помилка старту бота:', err);
    });

  // М'яка зупинка при вимкненні сервера Railway
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
};
