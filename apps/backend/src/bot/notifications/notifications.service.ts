import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaClient } from '@prisma/client';
import { getBot } from '../bot-instance';
import { google, classroom_v1 } from 'googleapis'; // Додали classroom_v1 для типів
import { Markup } from 'telegraf';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private prisma = new PrismaClient();

  @Cron(CronExpression.EVERY_MINUTE)
  async handleCron() {
    const now = new Date();
    const currentTime = now.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    this.logger.log(
      `[Крон] Час: ${currentTime}. Шукаю кому відправити дайджест...`,
    );

    try {
      const usersToNotify = await this.prisma.user.findMany({
        where: {
          morningDigestTime: currentTime,
          telegramId: { not: null },
        },
      });

      for (const user of usersToNotify) {
        if (!user.accessToken) continue;
        this.logger.log(`Надсилаю дайджест для ${user.name}`);
        await this.sendTasksUpdate(
          user.telegramId!.toString(),
          user.accessToken,
        );
      }
    } catch (error) {
      this.logger.error('Помилка при роботі крона', error);
    }
  }

  // 1. Форматуємо дедлайн з емодзі (ТЕПЕР З ПРАВИЛЬНИМ ТИПОМ)
  private formatDeadlineEmoji(task: classroom_v1.Schema$CourseWork): string {
    if (!task.dueDate || !task.dueDate.day || !task.dueDate.month) return '♾️';

    const day = String(task.dueDate.day).padStart(2, '0');
    const month = String(task.dueDate.month).padStart(2, '0');
    return `⏳ ${day}.${month}`;
  }

  // 2. Скорочуємо довгі назви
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
      this.logger.log(
        `[Classroom API] Спроба отримати таски для ID: ${telegramId}`,
      );

      // --- НОВИЙ БЛОК: Отримуємо ігноровані таски ---
      const userRecord = await this.prisma.user.findFirst({
        where: { telegramId: BigInt(telegramId) },
        include: { ignoredTasks: true },
      });

      if (!userRecord) {
        this.logger.error(`Юзера з ТГ ID ${telegramId} не знайдено в БД`);
        return;
      }

      const ignoredTaskIds: string[] = (
        userRecord.ignoredTasks as { taskId: string }[]
      ).map((t) => t.taskId);
      // ----------------------------------------------

      const auth = new google.auth.OAuth2();
      auth.setCredentials({ access_token: accessToken });
      const classroom = google.classroom({ version: 'v1', auth });

      const coursesRes = await classroom.courses.list({
        courseStates: ['ACTIVE'],
      });
      const courses = coursesRes.data.courses || [];

      let treeMessage = '';
      let totalTasks = 0;

      interface CourseWithTasks extends classroom_v1.Schema$Course {
        upcomingTasks: classroom_v1.Schema$CourseWork[];
      }

      const coursesWithTasks: CourseWithTasks[] = [];

      for (const course of courses) {
        const worksRes = await classroom.courses.courseWork.list({
          courseId: course.id!,
        });
        const works = worksRes.data.courseWork || [];
        console.log(works);
        // --- НОВИЙ БЛОК: Фільтрація ігнорованих ---
        // Залишаємо тільки ті таски, ID яких немає в масиві ignoredTaskIds
        const filteredWorks = works.filter(
          (task) => task.id && !ignoredTaskIds.includes(task.id),
        );

        // Беремо перші 3 з уже відфільтрованих
        const upcomingTasks = filteredWorks.slice(0, 3);
        // ------------------------------------------

        if (upcomingTasks.length > 0) {
          coursesWithTasks.push({ ...course, upcomingTasks });
          totalTasks += upcomingTasks.length;
        }
      }

      if (coursesWithTasks.length === 0) {
        treeMessage =
          '🎉 *Усі хвости закриті!* Можна відпочити. Мемний стікер скоро буде 😉';
      } else {
        coursesWithTasks.forEach((courseBlock, cIdx) => {
          const isLastCourse = cIdx === coursesWithTasks.length - 1;
          const courseName = this.truncateText(courseBlock.name, 30);
          treeMessage += `${isLastCourse ? '┗' : '┣'} 🎓 *${courseName}*\n`;

          const linePrefix = isLastCourse ? '  ' : '┃ ';

          courseBlock.upcomingTasks.forEach((task, tIdx) => {
            const isLastTask = tIdx === courseBlock.upcomingTasks.length - 1;
            const deadline = this.formatDeadlineEmoji(task);
            const title = this.truncateText(task.title, 25);
            const branch = isLastTask ? '┗' : '┣';
            const taskLine = `${deadline} | ${title}`;

            treeMessage += `${linePrefix}${branch} ${taskLine}\n`;
          });

          if (!isLastCourse) {
            treeMessage += `${linePrefix}\n`;
          }
        });
      }

      const header = isManual
        ? '🔄 **Твої актуальні хвости:**\n\n'
        : '🌅 **Ранковий дайджест:**\n\n';

      let finalMessage = header + treeMessage;

      if (totalTasks > 0) {
        finalMessage += `\n_Всього завдань: ${totalTasks}_`;
      }

      const keyboard = Markup.inlineKeyboard([
        [Markup.button.callback('Налаштувати ігнор 🙈', 'manage_ignore')],
      ]);

      await bot.telegram.sendMessage(telegramId, finalMessage, {
        parse_mode: 'Markdown',
        ...keyboard,
      });
      this.logger.log(`✅ Дайджест відправлено успішно!`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);

      this.logger.error(`Помилка Classroom API: ${message}`);

      if (message.includes('401')) {
        await bot.telegram.sendMessage(
          telegramId,
          '❌ Токен протух. Зайди на сайт і перелогінься.',
        );
      }
    }
  }

  private cooldowns = new Map<string, number>();

  isSpamming(telegramId: string): boolean {
    const now = Date.now();
    const lastUpdate = this.cooldowns.get(telegramId) || 0;
    if (now - lastUpdate < 30000) return true; // 30 секунд кд
    this.cooldowns.set(telegramId, now);
    return false;
  }
}
