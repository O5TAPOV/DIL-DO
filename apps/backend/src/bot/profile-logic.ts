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

  // Використовуємо dailyDigestTime (раніше morningDigestTime)
  const time = user.morningDigestTime || '08:00';
  const ignoredCount = user._count?.ignoredTasks || 0;
  const updatesStatus = user.wantsUpdateDigest ? '🔔 Увімкнено' : '🌴 Режим канікул (вимкнено)';
  const toggleAction = user.wantsUpdateDigest
    ? 'disable_updates'
    : 'enable_updates';

  const message = `👤 **Мій профіль**\n\n⏰ Час дайджесту: **${time}**\n🥷 Приховано: **${ignoredCount}**\n\n📢 Сповіщення: **${updatesStatus}**\n\nНалаштуй час або вимкни дайджест на літо:`;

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
        user.wantsUpdateDigest ? '🔕 Вимкнути дайджест (Канікули)' : '🔔 Увімкнути дайджест',
        toggleAction,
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

export const handleToggleUpdates = async (ctx: Context, enable: boolean) => {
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
