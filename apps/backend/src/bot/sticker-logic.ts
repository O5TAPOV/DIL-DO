import { Telegraf, Context } from 'telegraf';

// Тимчасовий масив для хардкод стікерів (на майбутнє)
const moeruChanStickers: string[] = [
  //Сюда добавляти айдішник стікерів
];

export const registerStickerHandlers = (bot: Telegraf<Context>) => {
  const ADMIN_ID = process.env.ADMIN_TELEGRAM_ID || '666793447';

  // Команда для адміна: коли адмін кидає стікер, бот видає його File ID
  bot.command('addsticker', async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID) {
      return ctx.reply('⚠️ Доступ заборонено.');
    }

    await ctx.reply(
      '🌟 **Додавання стікера**\n\n' +
        'Просто надішли мені будь-який стікер у цей чат, і я видам тобі його `file_id`, який ти зможеш додати до коду!',
      { parse_mode: 'Markdown' },
    );
  });

  // Ловимо стікери ТІЛЬКИ від адміна
  bot.on('sticker', async (ctx) => {
    if (ctx.from?.id.toString() === ADMIN_ID) {
      const fileId = ctx.message.sticker.file_id;
      await ctx.reply(
        `✅ Стікер зловлено! Ось його File ID:\n\n\`${fileId}\`\n\n` +
          `Скопіюй його та додай у масив \`moeruChanStickers\` в \`sticker-logic.ts\`.`,
        { parse_mode: 'Markdown' },
      );
    }
  });
};

/**
 * Відправляє стікер-похвалу (наприклад, коли закриті всі хвости)
 */
export const sendPraiseSticker = async (telegramId: string) => {
  if (moeruChanStickers.length === 0) return;
  const bot = require('./bot-instance').getBot();
  if (!bot) return;

  const randomSticker =
    moeruChanStickers[Math.floor(Math.random() * moeruChanStickers.length)];
  try {
    await bot.telegram.sendSticker(telegramId, randomSticker);
  } catch (error) {
    console.error('Помилка відправки стікера:', error);
  }
};
