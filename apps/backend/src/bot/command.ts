import { Context, Telegraf, NarrowedContext, Markup } from 'telegraf';
import { Update, CallbackQuery } from 'telegraf/types';
import { PrismaClient } from '@prisma/client';
import { NotificationsService } from './notifications/notifications.service';
import { showProfile, handleTimeShift, clearIgnoreList } from './profile-logic';
import {
  showCoursesList,
  showCourseTasks,
  handleHideTask,
} from './ignore-logic';

const prisma = new PrismaClient();
const notificationsService = new NotificationsService();

// Тип для обробки колбеків (кнопок під повідомленнями)
type CallbackCtx = NarrowedContext<
  Context<Update>,
  Update.CallbackQueryUpdate<CallbackQuery>
>;

/**
 * Головна клавіатура, яка завжди має бути під рукою у юзера
 */
export const mainKeyboard = () => {
  return Markup.keyboard([['Оновити хвости 🔄'], ['Мій профіль 👤']]).resize(); // resize робить кнопки компактними
};

export const registerHandlers = (bot: Telegraf<Context>) => {
  // -- ТЕКСТОВІ КОМАНДИ (Нижня клавіатура) --

  // Обробка натискання на "Мій профіль 👤"
  bot.hears(['Мій профіль 👤', /профіль/i], async (ctx) => {
    try {
      await showProfile(ctx);
    } catch (error) {
      console.error('Помилка профілю:', error);
      await ctx.reply('⚠️ Не вдалося відкрити профіль.');
    }
  });

  // Обробка натискання на "Оновити хвости 🔄"
  // Обробка натискання на "Оновити хвости 🔄"
  bot.hears(['Оновити хвости 🔄', /хвости/i, /update/i], async (ctx) => {
    const telegramId = ctx.from.id.toString();

    // Перевірка на спам
    if (notificationsService.isSpamming(telegramId)) {
      return ctx.reply('⏳ Зачекай трішки, я не залізна машина (кд 30 сек).');
    }

    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });

    // --- ОНОВЛЕНИЙ БЛОК ПЕРЕВІРКИ ---
    if (!user || !user.accessToken) {
      return ctx.reply(
        '🔧 **DIL-DO пройшов через технічне покращення!**\n\n' +
          'Щоб ми знову могли синхронізувати твої дедлайни з Classroom, потрібно оновити авторизацію. Це швидко, обіцяю! 👇',
        Markup.inlineKeyboard([
          [
            Markup.button.url(
              '🚀 Авторизуватися на сайті',
              'https://dil-do.up.railway.app/',
            ),
          ],
        ]),
      );
    }
    // -------------------------------

    await ctx.reply('🔄 Перевіряю Classroom...', mainKeyboard());

    await notificationsService.sendTasksUpdate(
      telegramId,
      user.accessToken,
      true,
    );
  });

  // -- INLINE КНОПКИ (Callback Actions) --

  // Перемикання часу в профілі
  bot.action(/^time_shift:(-?\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const shift = parseInt(mCtx.match[1], 10);
    await handleTimeShift(ctx, shift);
    await mCtx.answerCbQuery().catch(() => {}); // catch, щоб не падало, якщо запит застарів
  });

  // Відкриття списку курсів для ігнору
  bot.action('manage_ignore', async (ctx) => {
    await showCoursesList(ctx, 0);
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  // Очищення всього ігнор-листа
  bot.action('clear_ignore', async (ctx) => {
    await clearIgnoreList(ctx);
    await (ctx as CallbackCtx).answerCbQuery('Список очищено!').catch(() => {});
  });

  // Навігація по сторінках курсів
  bot.action(/^ig_clist:(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const page = parseInt(mCtx.match[1], 10);
    await showCoursesList(ctx, page);
    await mCtx.answerCbQuery().catch(() => {});
  });

  // Вибір конкретного курсу
  bot.action(/^ig_c:(.+):(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const courseId = mCtx.match[1];
    const page = parseInt(mCtx.match[2], 10);
    await showCourseTasks(ctx, courseId, page);
    await mCtx.answerCbQuery().catch(() => {});
  });

  // Приховування конкретної таски (ігнор)
  bot.action(/^ig_h:(.+):(.+):(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const taskId = mCtx.match[1];
    const courseId = mCtx.match[2];
    const page = parseInt(mCtx.match[3], 10);
    await handleHideTask(ctx, taskId, courseId, page);
    await mCtx.answerCbQuery('Додано в ігнор 🙈').catch(() => {});
  });

  // "Заглушка" для тексту пагінації (щоб кнопка не "годинничком" висіла)
  bot.action('ignore_noop', async (ctx) => {
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  // Повернення до головного дайджесту
  bot.action('refresh_tasks', async (ctx) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });

    if (user?.accessToken) {
      await ctx.editMessageText('🔄 Оновлюю дані...').catch(() => {});
      await notificationsService.sendTasksUpdate(
        telegramId,
        user.accessToken,
        true,
      );
    }
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  // Виклик профілю через інлайн (якщо треба)
  bot.action('open_profile', async (ctx) => {
    await showProfile(ctx);
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });
};
