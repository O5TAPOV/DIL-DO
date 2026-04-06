import { Telegraf, Context } from 'telegraf';
import { setBot } from './bot-instance';
import { registerHandlers, mainKeyboard } from './command'; // Імпортуємо клавіатуру
import * as dotenv from 'dotenv';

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
  bot.use((ctx, next) => {
    console.log('--- НОВИЙ АПДЕЙТ ---');
    console.log('Тип:', ctx.updateType);

    if (ctx.message && 'text' in ctx.message) {
      console.log('Текст повідомлення:', `"${ctx.message.text}"`);
    }
    return next();
  });

  // Реєструємо всі обробники з command.ts
  registerHandlers(bot);

  // Головна команда старт
  bot.start(async (ctx) => {
    await ctx.reply(
      'Привіт! Помічник Daily Integrated Learning & Data Optimizer (DIL-DO) готовий до роботи. 🚀\n\nСкористайся кнопками нижче, щоб керувати своїми "хвостами":',
      mainKeyboard(), // Викочуємо клавіатуру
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
