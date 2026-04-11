import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { prisma } from '../../prisma/prisma.client';
import { getBot } from '../bot-instance';
import { google, classroom_v1 } from 'googleapis';
import { Markup } from 'telegraf';
import { BroadcastService } from '../broadcast.service';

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

      // Перевірка нагадувань для розсилок (чернеток)
      const pendingBroadcasts = await this.prisma.broadcast.findMany({
        where: {
          status: 'DRAFT',
          remindAt: { lte: now },
        },
      });

      for (const broadcast of pendingBroadcasts) {
        this.logger.log(`Надсилаю нагадування про розсилку: ${broadcast.id}`);
        await this.broadcastService.sendPreview(broadcast.id, broadcast.content);
        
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

  private escapeHTML(text: string | null | undefined): string {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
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
        include: { ignoredTasks: true, ignoredCourses: true },
      });

      if (!userRecord || !userRecord.refreshToken) return; // Додав перевірку на refreshToken

      const auth = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
      );

      // ВИПРАВЛЕНО: використовуємо userRecord
      auth.setCredentials({ refresh_token: userRecord.refreshToken });

      // ВИПРАВЛЕНО: прибрав запис у змінну credentials, яка не використовується
      await auth.refreshAccessToken();

      // Авто-рефреш: якщо токен оновиться, записуємо в базу
      auth.on('tokens', (tokens) => {
        if (tokens.access_token) {
          this.prisma.user
            .update({
              where: { telegramId: BigInt(telegramId) },
              data: { accessToken: tokens.access_token },
            })
            .catch((err) => this.logger.error(`[DB ERROR] Refresh: ${err}`));
        }
      });

      const classroom = google.classroom({ version: 'v1', auth });

      // ФІКС ТИПУ: кажемо, що нам треба тільки data, ігноруючи проблемні headers
      let coursesRes: { data: classroom_v1.Schema$ListCoursesResponse };

      try {
        const response = await classroom.courses.list({
          courseStates: ['ACTIVE'],
          studentId: 'me',
        });
        coursesRes = response; // Тепер TS не буде лаятися на хедери
      } catch (e: unknown) {
        // ФІКС ESLint для .code
        const error = e as { code?: number };
        if (error.code === 401) {
          this.logger.error(`[401] Токен юзера ${telegramId} протух.`);
          if (isManual) {
            await bot.telegram.sendMessage(
              telegramId,
              '🔑 <b>Сесія вичерпана.</b> Будь ласка, авторизуйтесь знову через /start.',
              { parse_mode: 'HTML' },
            );
          }
          return;
        }
        throw e;
      }

      let courses = coursesRes.data.courses || [];
      const ignoredCourseIds = userRecord.ignoredCourses.map(c => c.courseId);
      courses = courses.filter(c => c.id && !ignoredCourseIds.includes(c.id));
      
      // ФІКС: явно вказуємо тип масиву, щоб ESLint не бачив any
      const coursesWithTasks: CourseWithTasks[] = [];
      let totalTasksCount = 0;

      for (const course of courses) {
        try {
          const courseId = course.id!;

          // 1. Отримуємо всі завдання курсу
          const worksRes = await classroom.courses.courseWork.list({
            courseId,
          });
          const works = worksRes.data.courseWork || [];

          // 2. Отримуємо ТВОЇ здані роботи
          // ФІКС: використовуємо userId замість studentId і додаємо courseWorkId: '-'
          const submissionsRes =
            await classroom.courses.courseWork.studentSubmissions.list({
              courseId,
              courseWorkId: '-',
              userId: 'me',
            });

          const submissions = submissionsRes.data.studentSubmissions || [];

          // Створюємо список ID зданих завдань з типізацією
          const completedTaskIds: string[] = submissions
            .filter((s) => s.state === 'TURNED_IN' || s.state === 'RETURNED')
            .map((s) => s.courseWorkId)
            .filter((id): id is string => !!id); // Відсіюємо можливі undefined

          const ignoredTaskIds = userRecord.ignoredTasks.map((t) => t.taskId);

          // 3. Фільтруємо: не в ігнорі і НЕ в списку зданих
          const filteredWorks = works.filter(
            (t) =>
              t.id &&
              !ignoredTaskIds.includes(t.id) &&
              !completedTaskIds.includes(t.id),
          );

          const upcomingTasks = filteredWorks.slice(0, 3);

          if (upcomingTasks.length > 0) {
            coursesWithTasks.push({
              ...course,
              upcomingTasks,
            } as CourseWithTasks);
            totalTasksCount += upcomingTasks.length;
          }
        } catch (err) {
          this.logger.error(
            `Помилка курсу ${course.name}: ${err instanceof Error ? err.message : String(err)}`,
          );
          continue;
        }
      }

      let treeMessage = '';
      if (coursesWithTasks.length === 0) {
        treeMessage = '🎉 <b>Усі хвости закриті!</b>';
      } else {
        for (let i = 0; i < coursesWithTasks.length; i++) {
          const courseBlock = coursesWithTasks[i];
          const isLastCourse = i === coursesWithTasks.length - 1;

          const safeCourseName = this.escapeHTML(
            this.truncateText(courseBlock.name, 30),
          );
          let courseChunk = `${isLastCourse ? '┗' : '┣'} 🎓 <b>${safeCourseName}</b>\n`;
          const linePrefix = isLastCourse ? '   ' : '┃ ';

          courseBlock.upcomingTasks.forEach((task, tIdx) => {
            const isLastTask = tIdx === courseBlock.upcomingTasks.length - 1;
            const branch = isLastTask ? '┗' : '┣';
            // Екрануємо тайтл таски
            const safeTaskTitle = this.escapeHTML(
              this.truncateText(task.title, 25),
            );
            courseChunk += `${linePrefix}${branch} ${this.formatDeadlineEmoji(task)} | ${safeTaskTitle}\n`;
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
        totalTasksCount > 0 ? `\n<i>Всього: ${totalTasksCount}</i>` : '';

      const keyboard = Markup.inlineKeyboard([
        [Markup.button.callback('Налаштувати ігнор 🙈', 'ig_clist:0')],
        [Markup.button.callback('👤 Профіль', 'open_profile')],
      ]);

      await bot.telegram.sendMessage(
        telegramId,
        header + treeMessage + footer,
        {
          parse_mode: 'HTML',
          ...keyboard,
        },
      );

      // Якщо всі хвости закриті — надсилаємо стікер похвали!
      if (coursesWithTasks.length === 0) {
        const { sendPraiseSticker } = require('../sticker-logic');
        await sendPraiseSticker(telegramId);
      }
    } catch (error) {
      this.logger.error(`[CRITICAL] Error for ${telegramId}: ${error}`);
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
