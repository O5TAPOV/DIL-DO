import { Context, Markup } from 'telegraf';
import { prisma } from '../prisma/prisma.client';

export const showProfile = async (ctx: Context) => {
  const telegramId = ctx.from?.id.toString();
  if (!telegramId) return;

  const user = await prisma.user.findFirst({
    where: { telegramId: BigInt(telegramId) },
    include: { _count: { select: { ignoredTasks: true } } },
  });

  if (!user) return ctx.reply('Спочатку залогінься!');

  const time = user.morningDigestTime || '08:00';
  const ignoredCount = user._count?.ignoredTasks || 0;
  const digestStatus = user.wantsUpdateDigest ? '🔔 Увімкнено' : '🌴 Вимкнено (канікули)';
  const newsStatus = (user as any).wantsNewsBroadcast !== false ? '🔔 Увімкнено' : '🔕 Вимкнено';

  const message =
    `👤 **Мій профіль**\n\n` +
    `⏰ Час дайджесту: **${time}**\n` +
    `🥷 Приховано: **${ignoredCount}**\n\n` +
    `📅 Ранковий дайджест: **${digestStatus}**\n` +
    `📢 Новини проєкту: **${newsStatus}**\n\n` +
    `Налаштуй час або вимкни на літо:`;

  const keyboard = [
    [
      Markup.button.callback('➖ 1 год', 'time_shift:-60'),
      Markup.button.callback('➕ 1 год', 'time_shift:60'),
    ],
    [
      Markup.button.callback('➖ 30хв', 'time_shift:-30'),
      Markup.button.callback('➕ 30хв', 'time_shift:30'),
    ],
    [
      Markup.button.callback('➖ 15хв', 'time_shift:-15'),
      Markup.button.callback('➕ 15хв', 'time_shift:15'),
    ],
    [
      Markup.button.callback('➖ 5хв', 'time_shift:-5'),
      Markup.button.callback('➕ 5хв', 'time_shift:5'),
    ],
    [
      Markup.button.callback(
        user.wantsUpdateDigest ? '🔕 Вимкнути дайджест' : '🔔 Увімкнути дайджест',
        user.wantsUpdateDigest ? 'disable_digest' : 'enable_digest',
      ),
    ],
    [
      Markup.button.callback(
        (user as any).wantsNewsBroadcast !== false ? '🔕 Вимкнути новини' : '🔔 Увімкнути новини',
        (user as any).wantsNewsBroadcast !== false ? 'disable_news' : 'enable_news',
      ),
    ],
    [Markup.button.callback('🏠 Головне меню', 'refresh_tasks')],
  ];

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(message, {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard(keyboard),
      });
    } catch {
      /* ignore */
    }
  } else {
    await ctx.reply(message, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard(keyboard),
    });
  }
};

export const handleTimeShift = async (ctx: Context, shiftMinutes: number) => {
  const telegramId = ctx.from?.id.toString();
  if (!telegramId) return;

  const user = await prisma.user.findFirst({
    where: { telegramId: BigInt(telegramId) },
  });
  if (!user) return;

  const currentTime = user.morningDigestTime || '08:00';
  const [hours, minutes] = currentTime.split(':').map(Number);

  let totalMinutes = hours * 60 + minutes + shiftMinutes;
  if (totalMinutes < 0) totalMinutes += 1440;
  if (totalMinutes >= 1440) totalMinutes -= 1440;

  const newTime = `${Math.floor(totalMinutes / 60)
    .toString()
    .padStart(2, '0')}:${(totalMinutes % 60).toString().padStart(2, '0')}`;

  await prisma.user.update({
    where: { id: user.id },
    data: { morningDigestTime: newTime },
  });

  return showProfile(ctx);
};

export const handleToggleDigest = async (ctx: Context, enable: boolean) => {
  const telegramId = ctx.from?.id.toString();
  if (!telegramId) return;

  const user = await prisma.user.findFirst({
    where: { telegramId: BigInt(telegramId) },
  });
  if (!user) return;

  await prisma.user.update({
    where: { id: user.id },
    data: { wantsUpdateDigest: enable },
  });

  const statusMsg = enable ? '✅ Дайджест увімкнено!' : '🌴 Режим канікул! Дайджест вимкнено.';
  await ctx.answerCbQuery(statusMsg);
  return showProfile(ctx);
};

export const handleToggleNews = async (ctx: Context, enable: boolean) => {
  const telegramId = ctx.from?.id.toString();
  if (!telegramId) return;

  const user = await prisma.user.findFirst({
    where: { telegramId: BigInt(telegramId) },
  });
  if (!user) return;

  await (prisma.user as any).update({
    where: { id: user.id },
    data: { wantsNewsBroadcast: enable },
  });

  const statusMsg = enable ? '✅ Новини увімкнено!' : '🔕 Новини вимкнено.';
  await ctx.answerCbQuery(statusMsg);
  return showProfile(ctx);
};


export const clearIgnoreList = async (ctx: Context) => {
  const telegramId = ctx.from?.id.toString();
  if (!telegramId) return;

  try {
    const user = await prisma.user.findFirst({
      where: { telegramId: BigInt(telegramId) },
    });

    if (user) {
      await prisma.ignoredTask.deleteMany({
        where: { userId: user.id },
      });

      await ctx.answerCbQuery('✅ Ігнор-лист очищено!');
      return showProfile(ctx); // Оновлюємо повідомлення, щоб побачити "Приховано: 0"
    }
  } catch (error) {
    console.error('Помилка очищення:', error);
    await ctx.answerCbQuery('❌ Помилка при очищенні');
  }
};
