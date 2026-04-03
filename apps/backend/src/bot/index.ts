import { Telegraf, Context } from 'telegraf'; // Додав Context
import { setBot } from './bot-instance';
import { registerHandlers } from './command';
import * as dotenv from 'dotenv';

dotenv.config();

// Вказуємо нормальний тип Context замість any
let bot: Telegraf<Context>;

export const launchBot = () => {
  const token = process.env.BOT_TOKEN;
  if (!token) return;

  bot = new Telegraf<Context>(token);
  setBot(bot);

  bot.use((ctx, next) => {
    console.log('--- НОВИЙ АПДЕЙТ ---');
    console.log('Тип:', ctx.updateType);

    // Перевірка через 'in', щоб не бісити лінтер кастами
    if (ctx.message && 'text' in ctx.message) {
      console.log('Текст повідомлення:', `"${ctx.message.text}"`); // Лапки покажуть пробіли
    }
    return next();
  });

  registerHandlers(bot);

  bot.start(async (ctx) => {
    await ctx.reply(
      'Привіт! Помічник Daily Integrated Learning & Data Optimizer (DIL-DO) готовий до роботи. Тисни кнопку в меню.',
    );
  });

  void bot
    .launch({ dropPendingUpdates: true })
    .then(() => console.log('🤖 DIL-DO успішно запущений!'))
    .catch((err) => console.error('Помилка старту:', err));
};
