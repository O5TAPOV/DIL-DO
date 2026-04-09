"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearIgnoreList = exports.handleTimeShift = exports.showProfile = void 0;
const telegraf_1 = require("telegraf");
const prisma_client_1 = require("../prisma/prisma.client");
const showProfile = async (ctx) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId)
        return;
    const user = await prisma_client_1.prisma.user.findFirst({
        where: { telegramId: BigInt(telegramId) },
        include: { _count: { select: { ignoredTasks: true } } },
    });
    if (!user)
        return ctx.reply('Спочатку залогінься!');
    const time = user.morningDigestTime || '08:00';
    const ignoredCount = user._count?.ignoredTasks || 0;
    const message = `👤 **Мій профіль**\n\n⏰ Час дайджесту: **${time}**\n🥷 Приховано: **${ignoredCount}**\n\nНалаштуй час:`;
    const keyboard = [
        [
            telegraf_1.Markup.button.callback('➖ 1 год', 'time_shift:-60'),
            telegraf_1.Markup.button.callback('➕ 1 год', 'time_shift:60'),
        ],
        [
            telegraf_1.Markup.button.callback('➖ 30хв', 'time_shift:-30'),
            telegraf_1.Markup.button.callback('➕ 30хв', 'time_shift:30'),
        ],
        [
            telegraf_1.Markup.button.callback('➖ 15хв', 'time_shift:-15'),
            telegraf_1.Markup.button.callback('➕ 15хв', 'time_shift:15'),
        ],
        [
            telegraf_1.Markup.button.callback('➖ 5хв', 'time_shift:-5'),
            telegraf_1.Markup.button.callback('➕ 5хв', 'time_shift:5'),
        ],
        [telegraf_1.Markup.button.callback('🗑 Скинути ігнор-лист', 'clear_ignore')],
        [telegraf_1.Markup.button.callback('🏠 Головне меню', 'refresh_tasks')],
    ];
    if (ctx.callbackQuery) {
        try {
            await ctx.editMessageText(message, {
                parse_mode: 'Markdown',
                ...telegraf_1.Markup.inlineKeyboard(keyboard),
            });
        }
        catch {
        }
    }
    else {
        await ctx.reply(message, {
            parse_mode: 'Markdown',
            ...telegraf_1.Markup.inlineKeyboard(keyboard),
        });
    }
};
exports.showProfile = showProfile;
const handleTimeShift = async (ctx, shiftMinutes) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId)
        return;
    const user = await prisma_client_1.prisma.user.findFirst({
        where: { telegramId: BigInt(telegramId) },
    });
    if (!user)
        return;
    const currentTime = user.morningDigestTime || '08:00';
    const [hours, minutes] = currentTime.split(':').map(Number);
    let totalMinutes = hours * 60 + minutes + shiftMinutes;
    if (totalMinutes < 0)
        totalMinutes += 1440;
    if (totalMinutes >= 1440)
        totalMinutes -= 1440;
    const newTime = `${Math.floor(totalMinutes / 60)
        .toString()
        .padStart(2, '0')}:${(totalMinutes % 60).toString().padStart(2, '0')}`;
    await prisma_client_1.prisma.user.update({
        where: { id: user.id },
        data: { morningDigestTime: newTime },
    });
    return (0, exports.showProfile)(ctx);
};
exports.handleTimeShift = handleTimeShift;
const clearIgnoreList = async (ctx) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId)
        return;
    try {
        const user = await prisma_client_1.prisma.user.findFirst({
            where: { telegramId: BigInt(telegramId) },
        });
        if (user) {
            await prisma_client_1.prisma.ignoredTask.deleteMany({
                where: { userId: user.id },
            });
            await ctx.answerCbQuery('✅ Ігнор-лист очищено!');
            return (0, exports.showProfile)(ctx);
        }
    }
    catch (error) {
        console.error('Помилка очищення:', error);
        await ctx.answerCbQuery('❌ Помилка при очищенні');
    }
};
exports.clearIgnoreList = clearIgnoreList;
//# sourceMappingURL=profile-logic.js.map