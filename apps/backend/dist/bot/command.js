"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerHandlers = void 0;
const client_1 = require("@prisma/client");
const notifications_service_1 = require("./notifications/notifications.service");
const profile_logic_1 = require("./profile-logic");
const ignore_logic_1 = require("./ignore-logic");
const prisma = new client_1.PrismaClient();
const notificationsService = new notifications_service_1.NotificationsService();
const registerHandlers = (bot) => {
    bot.hears(['Мій профіль 👤', /профіль/i], async (ctx) => {
        await (0, profile_logic_1.showProfile)(ctx);
    });
    bot.hears(/Оновити хвости/i, async (ctx) => {
        const telegramId = ctx.from.id.toString();
        if (notificationsService.isSpamming(telegramId))
            return ctx.reply('⏳ Зачекай 30 сек.');
        const user = await prisma.user.findFirst({
            where: { telegramId: BigInt(telegramId) },
        });
        if (!user || !user.accessToken)
            return ctx.reply('❌ Залогінься на сайті!');
        await ctx.reply('🔄 Перевіряю Classroom...');
        await notificationsService.sendTasksUpdate(telegramId, user.accessToken, true);
    });
    bot.action('open_profile', async (ctx) => {
        await (0, profile_logic_1.showProfile)(ctx);
        await ctx.answerCbQuery?.();
    });
    bot.action(/^time_shift:(-?\d+)$/, async (ctx) => {
        const mCtx = ctx;
        const shift = parseInt(mCtx.match[1], 10);
        await (0, profile_logic_1.handleTimeShift)(ctx, shift);
        await mCtx.answerCbQuery?.();
    });
    bot.action('manage_ignore', async (ctx) => {
        await (0, ignore_logic_1.showCoursesList)(ctx, 0);
    });
    bot.action('clear_ignore', async (ctx) => {
        await (0, profile_logic_1.clearIgnoreList)(ctx);
    });
    bot.action(/^ig_clist:(\d+)$/, async (ctx) => {
        const mCtx = ctx;
        const page = parseInt(mCtx.match[1], 10);
        await (0, ignore_logic_1.showCoursesList)(ctx, page);
    });
    bot.action(/^ig_c:(.+):(\d+)$/, async (ctx) => {
        const mCtx = ctx;
        const courseId = mCtx.match[1];
        const page = parseInt(mCtx.match[2], 10);
        await (0, ignore_logic_1.showCourseTasks)(ctx, courseId, page);
    });
    bot.action(/^ig_h:(.+):(.+):(\d+)$/, async (ctx) => {
        const mCtx = ctx;
        const taskId = mCtx.match[1];
        const courseId = mCtx.match[2];
        const page = parseInt(mCtx.match[3], 10);
        await (0, ignore_logic_1.handleHideTask)(ctx, taskId, courseId, page);
    });
    bot.action('ignore_noop', async (ctx) => {
        await ctx.answerCbQuery?.();
    });
    bot.action('refresh_tasks', async (ctx) => {
        const telegramId = ctx.from?.id.toString();
        if (!telegramId)
            return;
        const user = await prisma.user.findFirst({
            where: { telegramId: BigInt(telegramId) },
        });
        if (user?.accessToken) {
            await ctx.editMessageText('🔄 Оновлюю дайджест...');
            await notificationsService.sendTasksUpdate(telegramId, user.accessToken, true);
        }
        await ctx.answerCbQuery?.();
    });
};
exports.registerHandlers = registerHandlers;
//# sourceMappingURL=command.js.map