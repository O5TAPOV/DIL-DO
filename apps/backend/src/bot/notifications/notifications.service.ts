import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { prisma } from '../../prisma/prisma.client';
import { getBot } from '../bot-instance';
import { Markup } from 'telegraf';
import { BroadcastService } from '../broadcast.service';
import { StatsService } from '../../modules/users/stats.service';
import { StatsData, CourseDetail, TaskDetail } from '../../modules/users/types';
import { sendPraiseSticker } from '../sticker-logic';
import { classroom_v1 } from 'googleapis';
import { mainKeyboard } from '../command';
import { InlineKeyboardButton } from 'telegraf/types';

// Інтерфейс для усунення помилок ESLint про "any"
interface CourseWithTasks extends classroom_v1.Schema$Course {
  upcomingTasks: classroom_v1.Schema$CourseWork[];
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private prisma = prisma;
  private cooldowns = new Map<string, number>();
  private broadcastService = new BroadcastService();

  constructor(private readonly statsService: StatsService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleCron() {
    const now = new Date();
    const currentTime = now.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Europe/Kyiv',
    });

    this.logger.log(`[Крон] Перевірка... Поточний час: ${currentTime}`);

    try {
      const usersToNotify = await this.prisma.user.findMany({
        where: {
          morningDigestTime: currentTime,
          telegramId: { not: null },
          accessToken: { not: null },
          wantsUpdateDigest: true, // Враховуємо прапорець (для режиму канікул)
        },
      });

      for (const user of usersToNotify) {
        this.logger.log(
          `Надсилаю дайджест для: ${user.name || user.telegramId?.toString() || 'Unknown'}`,
        );
        await this.sendTasksUpdate(user.id, user.telegramId!.toString(), false);
      }

      // Перевірка нагадувань для розсилок (чернеток)
      const pendingBroadcasts = await this.prisma.broadcast.findMany({
        where: {
          status: 'DRAFT',
          remindAt: { lte: now },
        },
      });

      for (const broadcast of pendingBroadcasts) {
        this.logger.log(`Надсилаю нагадування про розсилку: ${broadcast.id}`);
        await this.broadcastService.sendPreview(
          broadcast.id,
          broadcast.content,
        );

        // Очищаємо час нагадування, щоб не спамити щохвилини
        await this.prisma.broadcast.update({
          where: { id: broadcast.id },
          data: { remindAt: null },
        });
      }
    } catch (error) {
      this.logger.error('Помилка при роботі крона:', error);
    }
  }

  private formatDeadlineEmoji(task: TaskDetail): string {
    if (task.isOverdue) return '⚠️';
    if (!task.dueDate) return '♾️';
    return `⏳ ${task.dueDate}`;
  }

  private truncateText(
    text: string | null | undefined,
    maxLength: number = 35,
  ): string {
    if (!text) return 'Без назви';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  private escapeHTML(text: string | null | undefined): string {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  async sendTasksUpdate(
    userId: string,
    telegramId: string,
    isManual = false,
    providerIndex = 0,
  ) {
    const bot = getBot();
    if (!bot) return;

    try {
      const stats = await this.statsService.getStats(userId);
      const coursesWithTasks = stats.detailedCourses.filter(
        (c) => c.upcomingTasks.length > 0,
      );

      const providers = Array.from(
        new Set(coursesWithTasks.map((c) => c.provider || 'GOOGLE')),
      );
      const activeProvider = providers[providerIndex] || providers[0];
      const providerCourses = coursesWithTasks.filter(
        (c) => (c.provider || 'GOOGLE') === activeProvider,
      );

      const totalTasksCount = coursesWithTasks.reduce(
        (acc, c) => acc + c.upcomingTasks.length,
        0,
      );

      let treeMessage = '';
      if (coursesWithTasks.length === 0) {
        treeMessage = '🎉 <b>Усі хвости закриті!</b>';
      } else {
        const providerName =
          activeProvider === 'GOOGLE' ? 'Google Classroom' : activeProvider;
        treeMessage = `🌐 <b>Система: ${providerName}</b>\n\n`;

        for (let i = 0; i < providerCourses.length; i++) {
          const courseBlock = providerCourses[i];
          const isLastCourse = i === providerCourses.length - 1;

          const safeCourseName = this.escapeHTML(
            this.truncateText(courseBlock.name, 30),
          );

          const providerEmoji = courseBlock.provider === 'GOOGLE' ? '🎓' : '🎨';
          let courseChunk = `${isLastCourse ? '┗' : '┣'} ${providerEmoji} <b>${safeCourseName}</b>\n`;
          const linePrefix = isLastCourse ? '   ' : '┃ ';

          courseBlock.upcomingTasks.slice(0, 5).forEach((task, tIdx) => {
            const isLastTask =
              tIdx === Math.min(courseBlock.upcomingTasks.length, 5) - 1;
            const branch = isLastTask ? '┗' : '┣';
            const safeTaskTitle = this.escapeHTML(
              this.truncateText(task.title, 35),
            );

            const overdueLabel = task.isOverdue ? ' <b>❗ ПРОСТРОЧЕНО</b>' : '';
            courseChunk += `${linePrefix}${branch} ${this.formatDeadlineEmoji(task)} | ${safeTaskTitle}${overdueLabel}\n`;
          });

          if (!isLastCourse) courseChunk += `${linePrefix}\n`;

          if ((treeMessage + courseChunk).length > 3500) {
            treeMessage += `\n<i>...та ще частина курсів не влазила в ліміт</i>`;
            break;
          }
          treeMessage += courseChunk;
        }
      }

      const header = isManual
        ? '🔄 <b>Твої актуальні хвости:</b>\n\n'
        : '🌅 <b>Щоденний дайджест:</b>\n\n';
      const footer =
        totalTasksCount > 0
          ? `\n<i>Всього завдань: ${totalTasksCount}</i>`
          : '';

      const buttons: InlineKeyboardButton.CallbackButton[][] = [];

      // Pagination buttons
      if (providers.length > 1) {
        const row: InlineKeyboardButton.CallbackButton[] = [];
        if (providerIndex > 0) {
          row.push(
            Markup.button.callback(
              '⬅️ Назад',
              `tasks_page:${providerIndex - 1}`,
            ),
          );
        }
        row.push(
          Markup.button.callback(
            `${providerIndex + 1} / ${providers.length}`,
            'ignore_noop',
          ),
        );
        if (providerIndex < providers.length - 1) {
          row.push(
            Markup.button.callback(
              'Вперед ➡️',
              `tasks_page:${providerIndex + 1}`,
            ),
          );
        }
        buttons.push(row);
      }

      buttons.push([
        Markup.button.callback('Налаштувати ігнор 🙈', 'ig_clist:0'),
      ]);
      buttons.push([Markup.button.callback('👤 Профіль', 'open_profile')]);

      const keyboard = Markup.inlineKeyboard(buttons);

      if (isManual && providerIndex > 0) {
        await bot.telegram
          .editMessageText(
            telegramId,
            undefined, // messageId - this is tricky in sendTasksUpdate
            undefined, // inlineMessageId
            header + treeMessage + footer,
            { parse_mode: 'HTML', ...keyboard },
          )
          .catch(async () => {
            // Fallback to new message
            await bot.telegram.sendMessage(
              telegramId,
              header + treeMessage + footer,
              { parse_mode: 'HTML', ...keyboard },
            );
          });
      } else {
        await bot.telegram.sendMessage(
          telegramId,
          header + treeMessage + footer,
          {
            parse_mode: 'HTML',
            ...keyboard,
          },
        );
      }

      if (coursesWithTasks.length === 0) {
        await sendPraiseSticker(telegramId);
      }
    } catch (error: any) {
      this.logger.error(
        `[CRITICAL] Error for ${telegramId}: ${error.message || error}`,
      );
    }
  }

  async sendDailyDigest(telegramId: string, stats: StatsData) {
    const bot = getBot();
    if (!bot) return;

    const message =
      `🌅 <b>Твій щоденний звіт:</b>\n\n` +
      `📊 Рівень: ${stats.gamification.level}\n` +
      `🔥 Стрік: ${stats.gamification.streak} днів\n` +
      `🚀 Ранг: ${stats.gamification.rank}\n\n` +
      `📅 Завдань сьогодні: ${stats.deadlines}\n` +
      `✅ Ефективність: ${stats.efficiency}%`;

    await bot.telegram.sendMessage(telegramId, message, {
      parse_mode: 'HTML',
      ...mainKeyboard,
    });
  }

  isSpamming(telegramId: string): boolean {
    const now = Date.now();
    const lastUpdate = this.cooldowns.get(telegramId) || 0;
    if (now - lastUpdate < 30000) return true;
    this.cooldowns.set(telegramId, now);
    return false;
  }
}
