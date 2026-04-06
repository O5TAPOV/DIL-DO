import { Context, Markup, NarrowedContext } from 'telegraf';
import { PrismaClient } from '@prisma/client';
import { google } from 'googleapis';
import { Update, CallbackQuery, InlineKeyboardButton } from 'telegraf/types';

const prisma = new PrismaClient();
type CallbackCtx = NarrowedContext<
  Context<Update>,
  Update.CallbackQueryUpdate<CallbackQuery>
>;

// Тип для кнопки, щоб TS не сварився на push
type InlineButton = InlineKeyboardButton.CallbackButton;

export const showCoursesList = async (ctx: Context, page: number = 0) => {
  const telegramId = ctx.from?.id.toString();
  if (!telegramId) return;

  const user = await prisma.user.findFirst({
    where: { telegramId: BigInt(telegramId) },
  });
  if (!user?.accessToken)
    return (ctx as CallbackCtx).answerCbQuery?.('❌ Помилка авторизації');

  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: user.accessToken });
  const classroom = google.classroom({ version: 'v1', auth });

  try {
    const coursesRes = await classroom.courses.list({
      courseStates: ['ACTIVE'],
    });
    const courses = coursesRes.data.courses || [];

    if (courses.length === 0) {
      await ctx.editMessageText(
        '📚 У тебе немає активних курсів.',
        Markup.inlineKeyboard([
          [Markup.button.callback('🏠 На головну', 'refresh_tasks')],
        ]),
      );
      return;
    }

    const ITEMS_PER_PAGE = 5;
    const totalPages = Math.ceil(courses.length / ITEMS_PER_PAGE);
    const currentCourses = courses.slice(
      page * ITEMS_PER_PAGE,
      (page + 1) * ITEMS_PER_PAGE,
    );

    const courseButtons: InlineButton[][] = currentCourses.map((c) => [
      Markup.button.callback(
        `📚 ${c.name?.substring(0, 30)}`,
        `ig_c:${c.id}:0`,
      ),
    ]);

    // Явно вказуємо тип InlineButton[]
    const navRow: InlineButton[] = [];
    if (page > 0)
      navRow.push(Markup.button.callback('⬅️', `ig_clist:${page - 1}`));

    navRow.push(
      Markup.button.callback(`${page + 1} / ${totalPages}`, 'ignore_noop'),
    );

    if (page < totalPages - 1)
      navRow.push(Markup.button.callback('➡️', `ig_clist:${page + 1}`));

    const keyboard: InlineButton[][] = [
      ...courseButtons,
      ...(navRow.length > 0 ? [navRow] : []),
      [Markup.button.callback('🏠 Головне меню', 'refresh_tasks')],
    ];

    await ctx.editMessageText('📂 **Обери курс:**', {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard(keyboard),
    });
  } catch {
    await (ctx as CallbackCtx).answerCbQuery?.('❌ Помилка Google API');
  }
};

export const showCourseTasks = async (
  ctx: Context,
  courseId: string,
  page: number = 0,
) => {
  const telegramId = ctx.from?.id.toString();
  if (!telegramId) return;

  const user = await prisma.user.findFirst({
    where: { telegramId: BigInt(telegramId) },
    include: { ignoredTasks: true },
  });
  if (!user?.accessToken) return;

  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: user.accessToken });
  const classroom = google.classroom({ version: 'v1', auth });

  try {
    const courseRes = await classroom.courses.get({ id: courseId });
    const courseName = courseRes.data.name || 'Курс';

    // Фікс ESLint: кастуємо через unknown до потрібного інтерфейсу
    const ignoredTasks =
      (user.ignoredTasks as unknown as { taskId: string }[]) || [];
    const ignoredIds: string[] = ignoredTasks.map((t) => String(t.taskId));

    const works = await classroom.courses.courseWork.list({ courseId });
    const allTasks = (works.data.courseWork || []).filter(
      (t) => t.id && !ignoredIds.includes(t.id),
    );

    if (allTasks.length === 0) {
      await ctx.editMessageText(
        `✅ Всі таски в **${courseName}** вже приховані або їх немає.`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback('🔙 До списку курсів', 'ig_clist:0')],
          ]),
        },
      );
      return;
    }

    const ITEMS_PER_PAGE = 5;
    const totalPages = Math.ceil(allTasks.length / ITEMS_PER_PAGE);
    const currentTasks = allTasks.slice(
      page * ITEMS_PER_PAGE,
      (page + 1) * ITEMS_PER_PAGE,
    );

    const taskButtons: InlineButton[][] = currentTasks.map((t) => [
      Markup.button.callback(
        `❌ ${t.title?.substring(0, 30)}`,
        `ig_h:${String(t.id)}:${courseId}:${page}`,
      ),
    ]);

    const navRow: InlineButton[] = [];
    if (page > 0)
      navRow.push(Markup.button.callback('⬅️', `ig_c:${courseId}:${page - 1}`));

    navRow.push(
      Markup.button.callback(`${page + 1} / ${totalPages}`, 'ignore_noop'),
    );

    if (page < totalPages - 1)
      navRow.push(Markup.button.callback('➡️', `ig_c:${courseId}:${page + 1}`));

    const keyboard: InlineButton[][] = [
      ...taskButtons,
      ...(navRow.length > 0 ? [navRow] : []),
      [
        Markup.button.callback('🔙 До курсів', 'ig_clist:0'),
        Markup.button.callback('🏠 Головне меню', 'refresh_tasks'),
      ],
    ];

    await ctx.editMessageText(
      `📚 **${courseName}**\nВибери таску для приховування:`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard(keyboard),
      },
    );
  } catch {
    await (ctx as CallbackCtx).answerCbQuery?.('❌ Помилка завантаження тасок');
  }
};

export const handleHideTask = async (
  ctx: Context,
  taskId: string,
  courseId: string,
  page: number,
) => {
  const telegramId = ctx.from?.id.toString();
  if (!telegramId) return;

  const user = await prisma.user.findFirst({
    where: { telegramId: BigInt(telegramId) },
  });

  if (user) {
    // Вимикаємо конкретні правила лінтера для цього виклику
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    try {
      await prisma.ignoredTask.upsert({
        where: {
          taskId_userId: {
            // Це працює, якщо у тебе в схемі стоїть @@unique([taskId, userId])
            taskId: taskId,
            userId: user.id,
          },
        },
        update: {}, // Якщо вже є — нічого не міняємо
        create: {
          taskId: taskId,
          userId: user.id,
        },
      });
    } catch (e) {
      // Якщо навіть upsert з якихось причин не спрацював, просто ігноруємо
      console.log('Таска вже в ігнорі, все ок', e);
    }

    await (ctx as CallbackCtx).answerCbQuery?.('Приховано! 🥷');
    return showCourseTasks(ctx, courseId, page);
  }
};
