import { prisma } from '../prisma/prisma.client';
import { getBot } from './bot-instance';

export class BroadcastService {
  /**
   * Розбирає сирий текст адміна на красивий шаблон.
   * Тепер підтримує HTML і не псує ручне форматування.
   */
  public prepareTemplate(rawHtml: string): string {
    // Вже не розбиваємо агресивно по крапках, щоб не псувати абзаци
    let beautified = '<b>🚀 DIL-DO Оновлення!</b>\n\n';
    
    // Якщо текст вже містить свою структуру (переноси рядків), просто додаємо його
    beautified += rawHtml + '\n\n';

    beautified += '<i>Ви можете вимкнути ці сповіщення у своєму профілі 👤</i>';
    return beautified;
  }


  /**
   * Масова розсилка всім підписаним користувачам
   */
  public async sendToAll(text: string) {
    const users = await prisma.user.findMany({
      where: {
        telegramId: { not: null },
        wantsUpdateDigest: true,
      },
      select: { telegramId: true },
    });

    const bot = getBot();
    let successCount = 0;
    let failCount = 0;

    for (const user of users) {
      try {
        await bot.telegram.sendMessage(user.telegramId!.toString(), text, {
          parse_mode: 'HTML',
        });
        successCount++;
        // Невелика затримка, щоб не спамити Telegram API
        await new Promise((resolve) => setTimeout(resolve, 50));
      } catch (error) {
        console.error(`Помилка відправки до ${user.telegramId}:`, error);
        failCount++;
      }
    }

    return { successCount, failCount };
  }

  /**
   * Надсилає прев'ю чернетки в адмін-чат з кнопками
   */
  public async sendPreview(draftId: string, content: string) {
    const bot = getBot();
    const adminChatId = process.env.FEEDBACK_CHAT_ID;
    if (!bot || !adminChatId) return;

    const { Markup } = await import('telegraf');

    await bot.telegram.sendMessage(
      adminChatId,
      '<b>🔔 Нагадування про розсилку!</b>\n\n' +
        '----------------------------------\n' +
        content +
        '\n----------------------------------\n\n' +
        '🚀 Надіслати всім користувачам?',
      {
        parse_mode: 'HTML',
        ...Markup.inlineKeyboard([
          [
            Markup.button.callback(
              '✅ Так, вогонь!',
              `broadcast_confirm:${draftId}`,
            ),
            Markup.button.callback(
              '❌ Ні, видали',
              `broadcast_cancel:${draftId}`,
            ),
          ],
          [Markup.button.callback('⏳ Нагадай пізніше', 'broadcast_later')],
        ]),
      },
    );
  }
}

