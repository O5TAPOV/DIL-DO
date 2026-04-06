import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaClient } from '@prisma/client';
import { getBot } from '../bot-instance';
import { google, classroom_v1 } from 'googleapis';
import { Markup } from 'telegraf';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private prisma = new PrismaClient();
  private cooldowns = new Map<string, number>();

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
        },
      });

      for (const user of usersToNotify) {
        this.logger.log(
          `Надсилаю дайджест для: ${user.name || user.telegramId?.toString() || 'Unknown'}`,
        );
        await this.sendTasksUpdate(
          user.telegramId!.toString(),
          user.accessToken!,
          false,
        );
      }
    } catch (error) {
      this.logger.error('Помилка при роботі крона:', error);
    }
  }

  private formatDeadlineEmoji(task: classroom_v1.Schema$CourseWork): string {
    if (!task.dueDate || !task.dueDate.day || !task.dueDate.month) return '♾️';
    const day = String(task.dueDate.day).padStart(2, '0');
    const month = String(task.dueDate.month).padStart(2, '0');
    return `⏳ ${day}.${month}`;
  }

  private truncateText(
    text: string | null | undefined,
    maxLength: number = 35,
  ): string {
    if (!text) return 'Без назви';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  async sendTasksUpdate(
    telegramId: string,
    accessToken: string,
    isManual = false,
  ) {
    const bot = getBot();
    if (!bot) return;

    try {
      const userRecord = await this.prisma.user.findFirst({
        where: { telegramId: BigInt(telegramId) },
        include: { ignoredTasks: true },
      });

      if (!userRecord) return;
      const userName = userRecord.name || telegramId;

      // Фікс: Явна типізація ігнорованих тасок
      const ignoredTasks =
        (userRecord.ignoredTasks as unknown as { taskId: string }[]) || [];
      const ignoredTaskIds: string[] = ignoredTasks.map((t) => t.taskId);

      const auth = new google.auth.OAuth2();
      auth.setCredentials({ access_token: accessToken });
      const classroom = google.classroom({ version: 'v1', auth });

      let coursesRes: { data: classroom_v1.Schema$ListCoursesResponse };

      try {
        const response = await classroom.courses.list({
          courseStates: ['ACTIVE'],
        });
        // 2. Присвоюємо значення
        coursesRes = response;
      } catch (e: unknown) {
        const errMsg = e instanceof Error ? e.message : String(e);
        this.logger.error(
          `[API ERROR] Немає доступу до курсів юзера ${userName}: ${errMsg}`,
        );
        if (isManual) {
          await bot.telegram.sendMessage(
            telegramId,
            '❌ Google Classroom не дає доступ до списку курсів. Можливо, термін дії авторизації вичерпано.',
          );
        }
        return;
      }

      // 3. Тепер тут .data вже не буде any, а буде Schema$ListCoursesResponse
      const courses =
        (coursesRes.data.courses as classroom_v1.Schema$Course[]) || [];
      const coursesWithTasks: (classroom_v1.Schema$Course & {
        upcomingTasks: classroom_v1.Schema$CourseWork[];
      })[] = [];

      let totalTasks = 0;

      for (const course of courses) {
        try {
          const worksRes = await classroom.courses.courseWork.list({
            courseId: course.id!,
          });
          // Фікс: типізуємо отримані роботи
          const works =
            (worksRes.data.courseWork as classroom_v1.Schema$CourseWork[]) ||
            [];

          const filteredWorks = works.filter(
            (task) => task.id && !ignoredTaskIds.includes(task.id),
          );

          const upcomingTasks = filteredWorks.slice(0, 3);

          if (upcomingTasks.length > 0) {
            coursesWithTasks.push({
              ...course,
              upcomingTasks,
            });
            totalTasks += upcomingTasks.length;
          }
        } catch (e: unknown) {
          const errMsg = e instanceof Error ? e.message : String(e);
          this.logger.warn(
            `[SKIP] Курс "${course.name || 'Unknown'}" недоступний для ${userName}: ${errMsg}`,
          );
          continue;
        }
      }

      let treeMessage = '';
      if (coursesWithTasks.length === 0) {
        treeMessage = '🎉 *Усі хвости закриті!*';
      } else {
        coursesWithTasks.forEach((courseBlock, cIdx) => {
          const isLastCourse = cIdx === coursesWithTasks.length - 1;
          treeMessage += `${isLastCourse ? '┗' : '┣'} 🎓 *${this.truncateText(courseBlock.name, 30)}*\n`;
          const linePrefix = isLastCourse ? '   ' : '┃ ';

          courseBlock.upcomingTasks.forEach((task, tIdx) => {
            const isLastTask = tIdx === courseBlock.upcomingTasks.length - 1;
            const branch = isLastTask ? '┗' : '┣';
            treeMessage += `${linePrefix}${branch} ${this.formatDeadlineEmoji(task)} | ${this.truncateText(task.title, 25)}\n`;
          });
          if (!isLastCourse) treeMessage += `${linePrefix}\n`;
        });
      }

      const header = isManual
        ? '🔄 **Твої актуальні хвости:**\n\n'
        : '🌅 **Ранковий дайджест:**\n\n';

      const keyboard = Markup.inlineKeyboard([
        [Markup.button.callback('Налаштувати ігнор 🙈', 'ig_clist:0')],
        [Markup.button.callback('👤 Профіль', 'open_profile')],
      ]);

      await bot.telegram.sendMessage(
        telegramId,
        header +
          treeMessage +
          (totalTasks > 0 ? `\n_Всього: ${totalTasks}_` : ''),
        { parse_mode: 'Markdown', ...keyboard },
      );
    } catch (error) {
      this.logger.error(
        `[CRITICAL] Помилка відправки для ${telegramId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  isSpamming(telegramId: string): boolean {
    const now = Date.now();
    const lastUpdate = this.cooldowns.get(telegramId) || 0;
    if (now - lastUpdate < 30000) return true;
    this.cooldowns.set(telegramId, now);
    return false;
  }
}
