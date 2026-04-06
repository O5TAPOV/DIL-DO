import { Telegraf, Context } from 'telegraf';
import { setBot } from './bot-instance';
import { registerHandlers, mainKeyboard } from './command'; // Імпортуємо клавіатуру
import * as dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

dotenv.config();

let bot: Telegraf<Context>;

export const launchBot = () => {
  const token = process.env.BOT_TOKEN;
  if (!token) {
    console.error('❌ BOT_TOKEN не знайдено в змінних оточення!');
    return;
  }

  bot = new Telegraf<Context>(token);
  setBot(bot);

  // Мідлвар для логування (корисно для відладки в Railway)
  bot.use(async (ctx, next) => {
    const user = ctx.from;
    const userName =
      user?.username ||
      `${user?.first_name || ''} ${user?.last_name || ''}`.trim() ||
      'ID: ' + user?.id;

    console.log(
      `\n--- [${new Date().toLocaleTimeString('uk-UA')}] UPDATE FROM: ${userName} ---`,
    );
    console.log('Тип:', ctx.updateType);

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

  // Реєструємо всі обробники з command.ts
  registerHandlers(bot);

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
      'Привіт! Помічник... готовий до роботи. 🚀',
      mainKeyboard(),
    );
  });

  // Якщо юзер пише щось, що ми не обробили в registerHandlers — нагадуємо про кнопки
  bot.on('text', async (ctx) => {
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
