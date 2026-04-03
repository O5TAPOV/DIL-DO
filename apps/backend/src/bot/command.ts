import { Context, Telegraf, NarrowedContext } from 'telegraf';
import { Update, CallbackQuery } from 'telegraf/types';
import { PrismaClient } from '@prisma/client';
import { NotificationsService } from './notifications/notifications.service';
import { showProfile, handleTimeShift, clearIgnoreList } from './profile-logic'; // Не забудь додати імпорт
import {
  showCoursesList,
  showCourseTasks,
  handleHideTask,
} from './ignore-logic';

const prisma = new PrismaClient();
const notificationsService = new NotificationsService();

type CallbackCtx = NarrowedContext<
  Context<Update>,
  Update.CallbackQueryUpdate<CallbackQuery>
>;

export const registerHandlers = (bot: Telegraf<Context>) => {
  // -- ТЕКСТОВІ КОМАНДИ (Клавіатура знизу) --

  // Виправлено: тепер бот реагує на кнопку з емодзі
  bot.hears(['Мій профіль 👤', /профіль/i], async (ctx) => {
    await showProfile(ctx);
  });

  bot.hears(/Оновити хвости/i, async (ctx) => {
    const telegramId = ctx.from.id.toString();
    if (notificationsService.isSpamming(telegramId))
      return ctx.reply('⏳ Зачекай 30 сек.');

    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });
    if (!user || !user.accessToken) return ctx.reply('❌ Залогінься на сайті!');

    await ctx.reply('🔄 Перевіряю Classroom...');
    await notificationsService.sendTasksUpdate(
      telegramId,
      user.accessToken,
      true,
    );
  });

  // -- INLINE КНОПКИ (CALLBACKS) --

  // Відкриття профілю через інлайнову кнопку (якщо вона десь залишилась)
  bot.action('open_profile', async (ctx) => {
    await showProfile(ctx);
    await (ctx as CallbackCtx).answerCbQuery?.();
  });

  // Логіка перемикання часу (+5хв, -1год і т.д.)
  bot.action(/^time_shift:(-?\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const shift = parseInt(mCtx.match[1], 10);
    await handleTimeShift(ctx, shift);
    await mCtx.answerCbQuery?.();
  });

  // Клік на "Налаштування ігнору"
  bot.action('manage_ignore', async (ctx) => {
    await showCoursesList(ctx, 0);
  });

  bot.action('clear_ignore', async (ctx) => {
    await clearIgnoreList(ctx);
  });

  bot.action(/^ig_clist:(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const page = parseInt(mCtx.match[1], 10);
    await showCoursesList(ctx, page);
  });

  bot.action(/^ig_c:(.+):(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const courseId = mCtx.match[1];
    const page = parseInt(mCtx.match[2], 10);
    await showCourseTasks(ctx, courseId, page);
  });

  bot.action(/^ig_h:(.+):(.+):(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const taskId = mCtx.match[1];
    const courseId = mCtx.match[2];
    const page = parseInt(mCtx.match[3], 10);
    await handleHideTask(ctx, taskId, courseId, page);
  });

  bot.action('ignore_noop', async (ctx) => {
    await (ctx as CallbackCtx).answerCbQuery?.();
  });

  bot.action('refresh_tasks', async (ctx) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });
    if (user?.accessToken) {
      await ctx.editMessageText('🔄 Оновлюю дайджест...');
      await notificationsService.sendTasksUpdate(
        telegramId,
        user.accessToken,
        true,
      );
    }
    await (ctx as CallbackCtx).answerCbQuery?.();
  });
};
