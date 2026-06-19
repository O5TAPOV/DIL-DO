import { Context, Telegraf, NarrowedContext, Markup } from 'telegraf';
import { Update, CallbackQuery } from 'telegraf/types';
import { messageToHtml } from './utils/html-utils';

import { prisma } from '../prisma/prisma.client';
import { NotificationsService } from './notifications/notifications.service';
import { StatsService } from '../modules/users/stats.service';
import {
  showProfile,
  handleTimeShift,
  handleToggleDigest,
  handleToggleNews,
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
    `⏳ <b>Коли нагадати про розсилку?</b>\n\n` +
    `Обрано час: <b>${timeStr}</b> (за Києвом)\n\n` +
    `<i>Використовуйте кнопки нижче, щоб налаштувати точний час:</i>`;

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
        parse_mode: 'HTML',
        ...keyboard,
      })
      .catch(() => {});
  } else {
    await ctx.reply(text, {
      parse_mode: 'HTML',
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

  const ADMIN_ID = process.env.ADMIN_TELEGRAM_ID || '666793447';

  // --- КОМАНДИ АДМІНІСТРАТОРА (Мають найвищий пріоритет) ---


  bot.command('draft', async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID) {
      return ctx.reply('⚠️ Ця команда доступна тільки адміністратору.');
    }

    const message = ctx.message;
    if (!message || !('text' in message)) return;

    // Регулярка для розбору: /draft v1.2.0 [Назва] Текст (тепер підтримує букви у версії)
    const match = message.text.match(/^\/draft\s+(v[a-zA-Z\d\.]+)?\s*(\[(.+?)\])?\s*([\s\S]*)$/i);

    if (!match || (!match[1] && !match[3] && !match[4])) {
      return ctx.reply(
        '💡 <b>Як створити розсилку v2.0?</b>\n\n' +
          'Напиши: <code>/draft v1.0.0 [Назва] Текст новини...</code>\n\n' +
          '• Версія та назва опціональні.',
        { parse_mode: 'HTML' },
      );
    }

    const version = match[1];
    const title = match[3];
    const rawContent = match[4]?.trim();

    if (!rawContent) return ctx.reply('❌ Текст новини не може бути порожнім.');

    const prefixLength = message.text.indexOf(rawContent);
    const payloadEntities = (message.entities || [])
      .filter((e) => e.offset >= prefixLength)
      .map((e) => ({ ...e, offset: e.offset - prefixLength }));

    const htmlContent = messageToHtml(rawContent, payloadEntities);

    // Створюємо прев'ю з повним оформленням для адміна
    const beautifiedPreview = broadcastService.prepareTemplate(htmlContent, {
      version,
      title,
      showFooter: true,
    });

    const draft = await prisma.broadcast.create({
      data: {
        content: htmlContent, // Зберігаємо ЧИСТИЙ контент в базу
        status: 'DRAFT',
        version,
        title,
      },
    });

    await broadcastService.sendPreview(draft.id, beautifiedPreview);

    await ctx.reply('✅ Чернетку створено. Перевір адмін-чат для підтвердження.');
  });

  // -- ТЕКСТОВІ КОМАНДИ (Нижня клавіатура) --

  // Обробка натискання на "Мій профіль 👤"
  bot.hears(['Мій профіль 👤', /^Мій профіль/i, /^профіль$/i], async (ctx) => {
    try {
      await showProfile(ctx);
    } catch (error) {
      console.error('Помилка профілю:', error);
      await ctx.reply('⚠️ Не вдалося відкрити профіль.');
    }
  });

  // Обробка натискання на "Оновити хвости 🔄"
  bot.hears(['Оновити хвости 🔄', /^Оновити хвости/i, /^хвости$/i, /^update$/i], async (ctx) => {

    const telegramId = ctx.from.id.toString();

    // Перевірка на спам
    if (notificationsService.isSpamming(telegramId)) {
      return ctx.reply('⏳ Зачекай трішки, я не залізна машина (кд 30 сек).');
    }

    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });

    if (!user || !user.accessToken) {
      return ctx.reply(
        '🔧 <b>DIL-DO пройшов через технічне покращення!</b>\n\n' +
          'Щоб ми знову могли синхронізувати твої дедлайни з Classroom, потрібно оновити авторизацію. Це швидко, обіцяю! 👇',
        {
          parse_mode: 'HTML',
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

    await ctx.reply('🔄 Перевіряю Classroom...', mainKeyboard());
    await notificationsService.sendTasksUpdate(user.id, telegramId, true);
  });

  // --- КНОПКА ПІДТРИМКИ ---
  bot.hears(['Підтримати проєкт ☕️', /підтримати/i, /donate/i], async (ctx) => {
    const donateUrl =
      process.env.DONATE_URL || 'https://send.monobank.ua/jar/ZYkgtJpsZ';
    await ctx.reply(
      '🌟 <b>Твоя підтримка — це наше ОЗП!</b>\n\n' +
        'DIL-DO розвивається завдяки ентузіазму, а сервери коштують як чашка кави. Якщо бот допоміг тобі не вилетіти з уніку — ти знаєш, що робити! 😉\n\n' +
        '👇 Будемо вдячні за будь-який донат на нашу банку:',
      {
        parse_mode: 'HTML',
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
      `💡 <b>Маєш ідею? Кажи!</b>\n\n` +
        `Твоє наступне повідомлення буде переслане розробнику.\n\n` +
        `📢 <b>Важливо:</b> Не пиши дурниць. У тебе залишилось <b>${remaining} спроби</b> на найближчі 2 години.`,
      {
        parse_mode: 'HTML',
        ...Markup.keyboard([['Скасувати ❌']]).resize(),
      },
    );

    (ctx as any).session = (ctx as any).session || {};
    (ctx as any).session.waitingForFeedback = true;
  });

  // --- КОМАНДА /connect ---
  bot.command('connect', async (ctx) => {
    await ctx.reply(
      '🛰️ <b>Підключення нових платформ</b>\n\n' +
        'Оберіть систему, яку хочете додати до свого хабу:',
      {
        parse_mode: 'HTML',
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

  bot.hears(/^Скасувати ❌$/i, async (ctx) => {
    (ctx as any).session = (ctx as any).session || {};
    (ctx as any).session.waitingForFeedback = false;
    await ctx.reply('Дія скасована.', mainKeyboard());
  });

  // -- INLINE КНОПКИ (Callback Actions) --

  bot.action(/^time_shift:(-?\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const shift = parseInt(mCtx.match[1], 10);
    await handleTimeShift(ctx, shift);
    await mCtx.answerCbQuery().catch(() => {});
  });

  bot.action('enable_digest', async (ctx) => {
    await handleToggleDigest(ctx, true);
  });

  bot.action('disable_digest', async (ctx) => {
    await handleToggleDigest(ctx, false);
  });

  bot.action('enable_news', async (ctx) => {
    await handleToggleNews(ctx, true);
  });

  bot.action('disable_news', async (ctx) => {
    await handleToggleNews(ctx, false);
  });

  // Залишаємо старі actions для зворотної сумісності (якщо хтось має старе меню)
  bot.action('enable_updates', async (ctx) => {
    await handleToggleDigest(ctx, true);
  });

  bot.action('disable_updates', async (ctx) => {
    await handleToggleDigest(ctx, false);
  });

  bot.action('manage_ignore', async (ctx) => {
    await showCoursesList(ctx, 0);
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  bot.action('clear_ignore', async (ctx) => {
    await clearIgnoreList(ctx);
    await (ctx as CallbackCtx).answerCbQuery('Список очищено!').catch(() => {});
  });

  bot.action(/^ig_clist:(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx & { match: RegExpMatchArray };
    const page = parseInt(mCtx.match[1], 10);
    await showCoursesList(ctx, page);
    await mCtx.answerCbQuery().catch(() => {});
  });

  // -- ОБРОБКА РОЗСИЛКИ (Admins only) --

  bot.action(/^broadcast_confirm:(.+):(.+)$/, async (ctx) => {
    if (ctx.from?.id.toString() !== ADMIN_ID)
      return ctx.answerCbQuery('Доступ заборонено.');

    const draftId = ctx.match[1];
    const type = ctx.match[2];

    const draft = await prisma.broadcast.findUnique({ where: { id: draftId } });

    if (!draft || draft.status !== 'DRAFT') {
      return ctx.answerCbQuery(
        '❌ Помилка: чернетку не знайдено або вже надіслано.',
      );
    }

    await ctx.editMessageText(`🚀 <b>Починаю розсилку (${type})...</b>`, {
      parse_mode: 'HTML',
    });

    // Готуємо фінальний текст для Telegram (з футером)
    const telegramText = broadcastService.prepareTemplate(draft.content, {
      version: draft.version || undefined,
      title: draft.title || undefined,
      showFooter: true,
    });

    const result = await broadcastService.sendToAll(telegramText, {
      isPoll: type === 'poll',
      broadcastId: draftId,
    });

    await prisma.broadcast.update({
      where: { id: draftId },
      data: { status: 'SENT' },
    });

    await ctx.reply(
      `✅ <b>Розсилку (${type}) завершено!</b>\n\n` +
        `📊 Результати:\n` +
        `• Успішно: ${result.successCount}\n` +
        `• Помилок: ${result.failCount}`,
      { parse_mode: 'HTML' },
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
    const draftId = (
      mCtx.callbackQuery as any
    ).message?.reply_markup?.inline_keyboard?.[0]?.[0]?.callback_data?.split(
      ':',
    )[1];

    if (draftId) {
      await showBroadcastDelayMenu(ctx, draftId);
    } else {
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
    if (!draft || !draft.remindAt) return ctx.answerCbQuery('❌ Помилка.');

    const newRemindAt = new Date(draft.remindAt.getTime() + shift * 60 * 1000);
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
      `✅ Окей! Нагадаю про цю розсилку сьогодні о <b>${timeStr}</b>.`,
      { parse_mode: 'HTML' },
    );
  });

  bot.action('broadcast_cancel_menu', async (ctx) => {
    await ctx.editMessageText('Дія скасована.');
  });

  // --- ОБРОБКА ГОЛОСУВАННЯ ---

  bot.action(/^poll_vote:(.+):(.+)$/, async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const broadcastId = ctx.match[1];
    const voteValue = ctx.match[2];

    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });

    if (!user) return ctx.answerCbQuery('⚠️ Авторизуйся на сайті спочатку.');

    const existing = await prisma.pollAnswer.findFirst({
      where: { userId: user.id, broadcastId },
    });

    if (existing) {
      return ctx.answerCbQuery('❌ Ти вже проголосував у цьому опитуванні.');
    }

    if (voteValue === 'custom') {
      await ctx.answerCbQuery('💡 Напишіть свій варіант як пропозицію!');
      (ctx as any).session = (ctx as any).session || {};
      (ctx as any).session.waitingForFeedback = true;
      (ctx as any).session.pollId = broadcastId;

      return ctx.reply(
        '💬 Напиши свій варіант одним повідомленням. Він буде зарахований як відповідь на опитування.',
        {
          ...Markup.keyboard([['Скасувати ❌']]).resize(),
        },
      );
    }

    await prisma.pollAnswer.create({
      data: { userId: user.id, broadcastId, answer: voteValue },
    });

    await ctx.answerCbQuery('✅ Твій голос враховано! +20 XP за активність ⚡️');
    await ctx.editMessageText(
      ctx.callbackQuery.message
        ? (ctx.callbackQuery.message as any).text +
            '\n\n✅ <b>Твій голос враховано!</b>'
        : '✅ Голос враховано',
      {
        parse_mode: 'HTML',
      },
    );
  });

  // --- IGNORE / HIDE LOGIC ---

  bot.action(/^ig_c:(.+):(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx;
    await showCourseTasks(ctx, ctx.match[1], parseInt(ctx.match[2], 10));
    await mCtx.answerCbQuery().catch(() => {});
  });

  bot.action(/^ig_h:(.+):(.+):(\d+)$/, async (ctx) => {
    const mCtx = ctx as CallbackCtx;
    await handleHideTask(
      ctx,
      ctx.match[1],
      ctx.match[2],
      parseInt(ctx.match[3], 10),
    );
    await mCtx.answerCbQuery('Додано в ігнор 🙈').catch(() => {});
  });

  bot.action('ignore_noop', async (ctx) => {
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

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

  bot.action(/^tasks_page:(\d+)$/, async (ctx) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;
    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });
    if (user)
      await notificationsService.sendTasksUpdate(
        user.id,
        telegramId,
        true,
        parseInt(ctx.match[1], 10),
      );
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  bot.action('connect_canvas', async (ctx) => {
    await (ctx as any).scene.enter(CANVAS_CONNECT_SCENE);
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });

  bot.action('open_profile', async (ctx) => {
    await showProfile(ctx);
    await (ctx as CallbackCtx).answerCbQuery().catch(() => {});
  });
};
