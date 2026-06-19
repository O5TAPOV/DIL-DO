import { prisma } from '../prisma/prisma.client';
import { getBot } from './bot-instance';

export class BroadcastService {
  /**
   * Розбирає сирий текст адміна на красивий шаблон.
   */
  /**
   * Розбирає сирий текст адміна на красивий шаблон.
   */
  public prepareTemplate(
    rawHtml: string,
    options?: { version?: string; title?: string; showFooter?: boolean },
  ): string {
    let beautified = '';

    if (options?.version || options?.title) {
      beautified += `<b>🚀 DIL-DO ${options.version || ''} ${options.title ? `| ${options.title}` : ''}</b>\n\n`;
    }

    beautified += rawHtml;

    if (options?.showFooter) {
      beautified +=
        '\n\n<i>Ви можете вимкнути ці сповіщення у своєму профілі 👤</i>';
    }

    return beautified;
  }

  /**
   * Масова розсилка всім підписаним користувачам
   */
  public async sendToAll(
    text: string,
    options?: { isPoll?: boolean; broadcastId?: string },
  ) {
    const users = await prisma.user.findMany({
      where: {
        telegramId: { not: null },
        wantsNewsBroadcast: true,
      },
      select: { telegramId: true },
    });

    const bot = getBot();
    let successCount = 0;
    let failCount = 0;

    const { Markup } = await import('telegraf');

    for (const user of users) {
      try {
        const extra: any = { parse_mode: 'HTML' };

        if (options?.isPoll && options.broadcastId) {
          Object.assign(
            extra,
            Markup.inlineKeyboard([
              [
                Markup.button.callback(
                  '✅ Так',
                  `poll_vote:${options.broadcastId}:yes`,
                ),
                Markup.button.callback(
                  '❌ Ні',
                  `poll_vote:${options.broadcastId}:no`,
                ),
              ],
              [
                Markup.button.callback(
                  '💡 Свій варіант',
                  `poll_vote:${options.broadcastId}:custom`,
                ),
              ],
            ]),
          );
        }

        await bot.telegram.sendMessage(
          user.telegramId!.toString(),
          text,
          extra,
        );
        successCount++;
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
              '✅ ТАК (Це оновлення)',
              `broadcast_confirm:${draftId}:update`,
            ),
            Markup.button.callback(
              '📊 ТАК (Це опитування)',
              `broadcast_confirm:${draftId}:poll`,
            ),
          ],
          [
            Markup.button.callback(
              '❌ Ні, видали',
              `broadcast_cancel:${draftId}`,
            ),
            Markup.button.callback('⏳ Пізніше', 'broadcast_later'),
          ],
        ]),
      },
    );
  }
}
