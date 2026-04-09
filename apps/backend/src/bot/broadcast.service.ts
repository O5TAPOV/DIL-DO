import { prisma } from '../prisma/prisma.client';
import { getBot } from './bot-instance';

export class BroadcastService {
  /**
   * Розбирає сирий текст адміна на красивий шаблон.
   * Очікує формат "Категорія: Текст. Категорія: Текст."
   */
  public prepareTemplate(rawText: string): string {
    const lines = rawText.split('.').map(s => s.trim()).filter(Boolean);
    let beautified = '🚀 **DIL-DO Оновлення!**\n\n';

    let hasContent = false;
    lines.forEach(line => {
      if (line.includes(':')) {
        const [category, ...descParts] = line.split(':');
        const desc = descParts.join(':').trim();
        beautified += `**${category.trim()}:**\n• ${desc}\n\n`;
        hasContent = true;
      }
    });

    if (!hasContent) {
      beautified += rawText;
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
        await new Promise(resolve => setTimeout(resolve, 50));
      } catch (error) {
        console.error(`Помилка відправки до ${user.telegramId}:`, error);
        failCount++;
      }
    }

    return { successCount, failCount };
  }
}
