import { prisma } from '../prisma/prisma.client';
import { getBot } from './bot-instance';

export class BroadcastService {
  /**
   * Розбирає сирий текст адміна на красивий шаблон.
   * Очікує формат "Категорія: Текст. Категорія: Текст."
   * Або просто розділені крапками тези.
   */
  public prepareTemplate(rawText: string): string {
    // Розбиваємо по крапках, за якими йде пробіл або кінець рядка
    // Але ігноруємо крапки всередині скорочень (напр. "P.S.")
    const parts = rawText
      .split(/(?<=\w)\.\s+(?=[А-ЯA-Z])|(?<=\w)\.\s*$/)
      .map((s) => s.trim())
      .filter(Boolean);

    let beautified = '🚀 **DIL-DO Оновлення!**\n\n';
    let hasCategories = false;

    parts.forEach((part) => {
      if (part.includes(':')) {
        const [category, ...descParts] = part.split(':');
        const desc = descParts.join(':').trim();
        
        // Видаляємо крапку в кінці, якщо вона там є після спліту
        const cleanDesc = desc.replace(/\.$/, '');
        
        beautified += `**${category.trim()}:**\n• ${cleanDesc}\n\n`;
        hasCategories = true;
      } else {
        // Якщо це просто речення без категорії
        const cleanPart = part.replace(/\.$/, '');
        beautified += `• ${cleanPart}\n\n`;
      }
    });

    if (!hasCategories && parts.length === 0) {
      beautified += rawText + '\n\n';
    }

    beautified += '_Ви можете вимкнути ці сповіщення у своєму профілі 👤_';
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
          parse_mode: 'Markdown',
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
      '🔔 **Нагадування про розсилку!**\n\n' +
        '----------------------------------\n' +
        content +
        '\n----------------------------------\n\n' +
        '🚀 Надіслати всім користувачам?',
      {
        parse_mode: 'Markdown',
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
