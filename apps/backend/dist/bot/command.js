"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerHandlers = exports.mainKeyboard = void 0;
const telegraf_1 = require("telegraf");
const prisma_client_1 = require("../prisma/prisma.client");
const notifications_service_1 = require("./notifications/notifications.service");
const profile_logic_1 = require("./profile-logic");
const ignore_logic_1 = require("./ignore-logic");
const notificationsService = new notifications_service_1.NotificationsService();
const mainKeyboard = () => {
    return telegraf_1.Markup.keyboard([['Оновити хвости 🔄'], ['Мій профіль 👤']]).resize();
};
exports.mainKeyboard = mainKeyboard;
const registerHandlers = (bot) => {
    bot.hears(['Мій профіль 👤', /профіль/i], async (ctx) => {
        try {
            await (0, profile_logic_1.showProfile)(ctx);
        }
        catch (error) {
            console.error('Помилка профілю:', error);
            await ctx.reply('⚠️ Не вдалося відкрити профіль.');
        }
    });
    bot.hears(['Оновити хвости 🔄', /хвости/i, /update/i], async (ctx) => {
        const telegramId = ctx.from.id.toString();
        if (notificationsService.isSpamming(telegramId)) {
            return ctx.reply('⏳ Зачекай трішки, я не залізна машина (кд 30 сек).');
        }
        const user = await prisma_client_1.prisma.user.findFirst({
            where: { telegramId: BigInt(telegramId) },
        });
        if (!user || !user.accessToken) {
            return ctx.reply('🔧 **DIL-DO пройшов через технічне покращення!**\n\n' +
                'Щоб ми знову могли синхронізувати твої дедлайни з Classroom, потрібно оновити авторизацію. Це швидко, обіцяю! 👇', telegraf_1.Markup.inlineKeyboard([
                [
                    telegraf_1.Markup.button.url('🚀 Авторизуватися на сайті', 'https://dil-do.up.railway.app/'),
                ],
            ]));
        }
        await ctx.reply('🔄 Перевіряю Classroom...', (0, exports.mainKeyboard)());
        await notificationsService.sendTasksUpdate(telegramId, user.accessToken, true);
    });
    bot.action(/^time_shift:(-?\d+)$/, async (ctx) => {
        const mCtx = ctx;
        const shift = parseInt(mCtx.match[1], 10);
        await (0, profile_logic_1.handleTimeShift)(ctx, shift);
        await mCtx.answerCbQuery().catch(() => { });
    });
    bot.action('manage_ignore', async (ctx) => {
        await (0, ignore_logic_1.showCoursesList)(ctx, 0);
        await ctx.answerCbQuery().catch(() => { });
    });
    bot.action('clear_ignore', async (ctx) => {
        await (0, profile_logic_1.clearIgnoreList)(ctx);
        await ctx.answerCbQuery('Список очищено!').catch(() => { });
    });
    bot.action(/^ig_clist:(\d+)$/, async (ctx) => {
        const mCtx = ctx;
        const page = parseInt(mCtx.match[1], 10);
        await (0, ignore_logic_1.showCoursesList)(ctx, page);
        await mCtx.answerCbQuery().catch(() => { });
    });
    bot.action(/^ig_c:(.+):(\d+)$/, async (ctx) => {
        const mCtx = ctx;
        const courseId = mCtx.match[1];
        const page = parseInt(mCtx.match[2], 10);
        await (0, ignore_logic_1.showCourseTasks)(ctx, courseId, page);
        await mCtx.answerCbQuery().catch(() => { });
    });
    bot.action(/^ig_h:(.+):(.+):(\d+)$/, async (ctx) => {
        const mCtx = ctx;
        const taskId = mCtx.match[1];
        const courseId = mCtx.match[2];
        const page = parseInt(mCtx.match[3], 10);
        await (0, ignore_logic_1.handleHideTask)(ctx, taskId, courseId, page);
        await mCtx.answerCbQuery('Додано в ігнор 🙈').catch(() => { });
    });
    bot.action('ignore_noop', async (ctx) => {
        await ctx.answerCbQuery().catch(() => { });
    });
    bot.action('refresh_tasks', async (ctx) => {
        const telegramId = ctx.from?.id.toString();
        if (!telegramId)
            return;
        const user = await prisma_client_1.prisma.user.findFirst({
            where: { telegramId: BigInt(telegramId) },
        });
        if (user?.accessToken) {
            await ctx.editMessageText('🔄 Оновлюю дані...').catch(() => { });
            await notificationsService.sendTasksUpdate(telegramId, user.accessToken, true);
        }
        await ctx.answerCbQuery().catch(() => { });
    });
    bot.action('open_profile', async (ctx) => {
        await (0, profile_logic_1.showProfile)(ctx);
        await ctx.answerCbQuery().catch(() => { });
    });
};
exports.registerHandlers = registerHandlers;
//# sourceMappingURL=command.js.map