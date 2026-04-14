import { Context, Telegraf, NarrowedContext, Markup } from 'telegraf';
import { Update, CallbackQuery } from 'telegraf/types';
import { prisma } from '../prisma/prisma.client';
import { NotificationsService } from './notifications/notifications.service';
import { StatsService } from '../modules/users/stats.service';
import {
  showProfile,
  handleTimeShift,
  handleToggleUpdates,
  clearIgnoreList,
} from './profile-logic';
import { BroadcastService } from './broadcast.service';
import {
  showCoursesList,
  showCourseTasks,
  handleHideTask,
} from './ignore-logic';
import { CANVAS_CONNECT_SCENE } from './scenes/canvas-connect.scene';

// Видалено ручне створення, сервіси прийдуть через registerHandlers

// Тип для обробки колбеків (кнопок під повідомленнями)
type CallbackCtx = NarrowedContext<
  Context<Update>,
  Update.CallbackQueryUpdate<CallbackQuery>
>;

/**
 * Рендерить меню вибору часу нагадування для конкретної чернетки
 */
const showBroadcastDelayMenu = async (ctx: Context, draftId: string) => {
  const draft = await prisma.broadcast.findUnique({ where: { id: draftId } });
  if (!draft) return ctx.reply('❌ Чернетку не знайдено.');

  // Якщо час ще не встановлено, ставимо +15 хв від зараз
  let remindAt = draft.remindAt;
  if (!remindAt) {
    remindAt = new Date(Date.now() + 15 * 60 * 1000);
    await prisma.broadcast.update({
      where: { id: draftId },
      data: { remindAt },
    });
  }

  const timeStr = remindAt.toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Kyiv',
  });

  const text =
    `⏳ **Коли нагадати про розсилку?**\n\n` +
    `Обрано час: **${timeStr}** (за Києвом)\n\n` +
    `_Використовуйте кнопки нижче, щоб налаштувати точний час:_`;

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('➖ 1 год', `br_shift:${draftId}:-60`),
      Markup.button.callback('➕ 1 год', `br_shift:${draftId}:60`),
    ],
    [
      Markup.button.callback('➖ 15 хв', `br_shift:${draftId}:-15`),
      Markup.button.callback('➕ 15 хв', `br_shift:${draftId}:15`),
    ],
    [
      Markup.button.callback(
        `✅ ПІДТВЕРДИТИ НА ${timeStr}`,
        `br_approve:${draftId}`,
      ),
    ],
    [Markup.button.callback('❌ Скасувати', 'broadcast_cancel_menu')],
  ]);

  if (ctx.callbackQuery) {
    await ctx
      .editMessageText(text, {
        parse_mode: 'Markdown',
        ...keyboard,
      })
      .catch(() => {});
  } else {
    await ctx.reply(text, {
      parse_mode: 'Markdown',
      ...keyboard,
    });
  }
};

export const mainKeyboard = () => {
  return Markup.keyboard([
    ['Оновити хвости 🔄', 'Мій профіль 👤'],
    ['Пропозиції 💡', 'Підтримати проєкт ☕️'],
  ]).resize();
};

export const registerHandlers = (
  bot: Telegraf<Context>,
  notificationsService: NotificationsService,
  broadcastService: BroadcastService,
) => {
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
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [
              Markup.button.url(
                '🚀 Авторизуватися на сайті',
                'https://dil-do.up.railway.app/',
              ),
            ],
          ]),
        },
      );
    }
    // -------------------------------

    await ctx.reply('🔄 Перевіряю Classroom...', mainKeyboard());

    await notificationsService.sendTasksUpdate(user.id, telegramId, true);
  });

  // --- КНОПКА ПІДТРИМКИ ---
  bot.hears(['Підтримати проєкт ☕️', /підтримати/i, /donate/i], async (ctx) => {
    const donateUrl =
      process.env.DONATE_URL || 'https://send.monobank.ua/jar/ZYkgtJpsZ';
    await ctx.reply(
      '🌟 **Твоя підтримка — це наше ОЗП!**\n\n' +
        'DIL-DO розвивається завдяки ентузіазму, а сервери коштують як чашка кави. Якщо бот допоміг тобі не вилетіти з уніку — ти знаєш, що робити! 😉\n\n' +
        '👇 Будемо вдячні за будь-який донат на нашу банку:',
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.url('☕️ Закинути на каву (MonoBank)', donateUrl)],
        ]),
      },
    );
  });

  // --- КНОПКА ПРОПОЗИЦІЙ ---
  bot.hears(['Пропозиції 💡', /пропозиція/i, /feedback/i], async (ctx) => {
    const telegramId = ctx.from.id.toString();

    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });

    if (!user) return ctx.reply('⚠️ Спочатку авторизуйся (/start).');

    // Рахуємо кількість фідбеків за останні 2 години
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const feedbackCount = await prisma.feedback.count({
      where: {
        userId: user.id,
        createdAt: { gte: twoHoursAgo },
      },
    });

    if (feedbackCount >= 3) {
      return ctx.reply(
        '⏳ **Вичерпано ліміт пропозицій!**\n\n' +
          'Ти вже надіслав 3 ідеї за останні 2 години. Зачекай трішки, щоб ми встигли переварити твої геніальні думки! 🧠',
      );
    }

    const remaining = 3 - feedbackCount;
    await ctx.reply(
      `💡 **Маєш ідею? Кажи!**\n\n` +
        `Твоє наступне повідомлення буде переслане розробнику. Напиши все одним повідомленням.\n\n` +
        `📢 **Важливо:** Не пиши дурниць, бо отримую бан у боті. У тебе залишилось **${remaining} спроби** на найближчі 2 години.`,
      {
        parse_mode: 'Markdown',
        ...Markup.keyboard([['Скасувати ❌']]).resize(),
      },
    );

    (ctx as any).session = (ctx as any).session || {};
    (ctx as any).session.waitingForFeedback = true;
  });

  // --- КОМАНДА /connect ---
  bot.command('connect', async (ctx) => {
    await ctx.reply(
      '🛰️ **Підключення нових платформ**\n\n' +
        'Оберіть систему, яку хочете додати до свого хабу:',
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [
            Markup.button.callback(
              '🎓 Google Classroom (Вже підключено)',
              'ignore_noop',
            ),
          ],
          [Markup.button.callback('🎨 Canvas (Beta)', 'connect_canvas')],
        ]),
      },
    );
  });


  bot.hears('Скасувати ❌', async (ctx) => {
    (ctx as any).session = (ctx as any).session || {};
    (ctx as any).session.waitingForFeedback = false;
    await ctx.reply('Дія скасована.', mainKeyboard());
  });

  const ADMIN_ID = process.env.ADMIN_TELEGRAM_ID || '666793447';

  // --- КОМАНДА /draft (Тільки для Адміна) ---
  bot.command('draft', async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID) {
      return ctx.reply('⚠️ Ця команда доступна тільки адміністратору.');
    }

    const rawText = ctx.payload;
    if (!rawText) {
      return ctx.reply(
        '💡 **Як створити розсилку?**\n\n' +
          'Напиши: `/draft Сайт: додав графіки. Бот: пофікшено баги.`\n\n' +
          'Бот автоматично зробить це красивим пост-дайджестом.',
        { parse_mode: 'Markdown' },
      );
    }

    const beautified = broadcastService.prepareTemplate(rawText);

    // Зберігаємо чернетку в базу
    const draft = await prisma.broadcast.create({
      data: { content: beautified, status: 'DRAFT' },
    });

    await ctx.reply(
      '👀 **Ось так виглядатиме розсилка:**\n\n' +
        '----------------------------------\n' +
        beautified +
        '\n----------------------------------\n\n' +
        '🚀 Надіслати всім користувачам?',
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [
            Markup.button.callback(
              '✅ Так, вогонь!',
              `broadcast_confirm:${draft.id}`,
            ),
            Markup.button.callback(
              '❌ Ні, видали',
              `broadcast_cancel:${draft.id}`,
            ),
          ],
          [Markup.button.callback('⏳ Нагадай пізніше', 'broadcast_later')],
        ]),
      },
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

  // Перемикання новин
  bot.action('enable_updates', async (ctx) => {
    await handleToggleUpdates(ctx, true);
  });

  bot.action('disable_updates', async (ctx) => {
    await handleToggleUpdates(ctx, false);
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

  // -- ОБРОБКА РОЗСИЛКИ (Admins only) --

  bot.action(/^broadcast_confirm:(.+)$/, async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID)
      return ctx.answerCbQuery('Доступ заборонено.');
    const draftId = ctx.match[1];
    const draft = await prisma.broadcast.findUnique({ where: { id: draftId } });

    if (!draft || draft.status !== 'DRAFT') {
      return ctx.answerCbQuery(
        '❌ Помилка: чернетку не знайдено або вже надіслано.',
      );
    }

    await ctx.editMessageText('🚀 **Починаю розсилку...**', {
      parse_mode: 'Markdown',
    });

    const result = await broadcastService.sendToAll(draft.content);

    await prisma.broadcast.update({
      where: { id: draftId },
      data: { status: 'SENT' },
    });

    await ctx.reply(
      `✅ **Розсилку завершено!**\n\n` +
        `📊 Результати:\n` +
        `• Успішно: ${result.successCount}\n` +
        `• Помилок: ${result.failCount}`,
      { parse_mode: 'Markdown' },
    );
  });

  bot.action(/^broadcast_cancel:(.+)$/, async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID)
      return ctx.answerCbQuery('Доступ заборонено.');
    const draftId = ctx.match[1];
    await prisma.broadcast.update({
      where: { id: draftId },
      data: { status: 'CANCELED' },
    });
    await ctx.editMessageText('❌ Розсилку скасовано та видалено.');
  });

  bot.action('broadcast_later', async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID)
      return ctx.answerCbQuery('Доступ заборонено.');
    const mCtx = ctx as CallbackCtx;
    // Шукаємо ID чернетки в кнопках попереднього повідомлення
    const draftId = (
      mCtx.callbackQuery as any
    ).message?.reply_markup?.inline_keyboard?.[0]?.[0]?.callback_data?.split(
      ':',
    )[1];

    if (draftId) {
      await showBroadcastDelayMenu(ctx, draftId);
    } else {
      // Якщо не знайшли в кнопках, беремо останню чернетку адміна
      const draft = await prisma.broadcast.findFirst({
        where: { status: 'DRAFT' },
        orderBy: { createdAt: 'desc' },
      });
      if (draft) await showBroadcastDelayMenu(ctx, draft.id);
      else await ctx.answerCbQuery('❌ Чернетку не знайдено.');
    }
  });

  bot.action(/^br_shift:(.+):(-?\d+)$/, async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID)
      return ctx.answerCbQuery('Доступ заборонено.');
    const draftId = ctx.match[1];
    const shift = parseInt(ctx.match[2], 10);

    const draft = await prisma.broadcast.findUnique({ where: { id: draftId } });
    if (!draft || !draft.remindAt)
      return ctx.answerCbQuery('❌ Помилка завантаження.');

    const newRemindAt = new Date(draft.remindAt.getTime() + shift * 60 * 1000);

    // Забороняємо ставити час у минулому при накрутці
    if (newRemindAt.getTime() < Date.now() - 60000) {
      return ctx.answerCbQuery('⚠️ Не можна поставити час у минулому!');
    }

    await prisma.broadcast.update({
      where: { id: draftId },
      data: { remindAt: newRemindAt },
    });

    await showBroadcastDelayMenu(ctx, draftId);
  });

  bot.action(/^br_approve:(.+)$/, async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID)
      return ctx.answerCbQuery('Доступ заборонено.');
    const draftId = ctx.match[1];
    const draft = await prisma.broadcast.findUnique({ where: { id: draftId } });
    if (!draft || !draft.remindAt) return ctx.answerCbQuery('❌ Помилка.');

    const timeStr = draft.remindAt.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Kyiv',
    });

    await ctx.editMessageText(
      `✅ Окей! Нагадаю про цю розсилку сьогодні о **${timeStr}**.`,
      { parse_mode: 'Markdown' },
    );
  });

  bot.action('broadcast_cancel_menu', async (ctx) => {
    await ctx.editMessageText('Дія скасована. Чернетка все ще в базі.');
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
      await notificationsService.sendTasksUpdate(user.id, telegramId, true);
    }
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  // Навігація в каруселі завдань
  bot.action(/^tasks_page:(\d+)$/, async (ctx) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const page = parseInt(ctx.match[1], 10);
    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });

    if (user) {
      await notificationsService.sendTasksUpdate(
        user.id,
        telegramId,
        true,
        page,
      );
    }
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  // Підключення Canvas (вхід у сцену)
  bot.action('connect_canvas', async (ctx) => {
    await (ctx as any).scene.enter(CANVAS_CONNECT_SCENE);
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  // Виклик профілю через інлайн (якщо треба)
  bot.action('open_profile', async (ctx) => {
    await showProfile(ctx);
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });
};
