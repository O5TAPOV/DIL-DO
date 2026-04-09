"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleHideTask = exports.showCourseTasks = exports.showCoursesList = void 0;
const telegraf_1 = require("telegraf");
const prisma_client_1 = require("../prisma/prisma.client");
const googleapis_1 = require("googleapis");
const showCoursesList = async (ctx, page = 0) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId)
        return;
    const user = await prisma_client_1.prisma.user.findFirst({
        where: { telegramId: BigInt(telegramId) },
    });
    if (!user?.accessToken)
        return ctx.answerCbQuery?.('❌ Помилка авторизації');
    const auth = new googleapis_1.google.auth.OAuth2();
    auth.setCredentials({ access_token: user.accessToken });
    const classroom = googleapis_1.google.classroom({ version: 'v1', auth });
    try {
        const coursesRes = await classroom.courses.list({
            courseStates: ['ACTIVE'],
        });
        const courses = coursesRes.data.courses || [];
        if (courses.length === 0) {
            await ctx.editMessageText('📚 У тебе немає активних курсів.', telegraf_1.Markup.inlineKeyboard([
                [telegraf_1.Markup.button.callback('🏠 На головну', 'refresh_tasks')],
            ]));
            return;
        }
        const ITEMS_PER_PAGE = 5;
        const totalPages = Math.ceil(courses.length / ITEMS_PER_PAGE);
        const currentCourses = courses.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);
        const courseButtons = currentCourses.map((c) => [
            telegraf_1.Markup.button.callback(`📚 ${c.name?.substring(0, 30)}`, `ig_c:${c.id}:0`),
        ]);
        const navRow = [];
        if (page > 0)
            navRow.push(telegraf_1.Markup.button.callback('⬅️', `ig_clist:${page - 1}`));
        navRow.push(telegraf_1.Markup.button.callback(`${page + 1} / ${totalPages}`, 'ignore_noop'));
        if (page < totalPages - 1)
            navRow.push(telegraf_1.Markup.button.callback('➡️', `ig_clist:${page + 1}`));
        const keyboard = [
            ...courseButtons,
            ...(navRow.length > 0 ? [navRow] : []),
            [telegraf_1.Markup.button.callback('🏠 Головне меню', 'refresh_tasks')],
        ];
        await ctx.editMessageText('📂 **Обери курс:**', {
            parse_mode: 'Markdown',
            ...telegraf_1.Markup.inlineKeyboard(keyboard),
        });
    }
    catch {
        await ctx.answerCbQuery?.('❌ Помилка Google API');
    }
};
exports.showCoursesList = showCoursesList;
const showCourseTasks = async (ctx, courseId, page = 0) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId)
        return;
    const user = await prisma_client_1.prisma.user.findFirst({
        where: { telegramId: BigInt(telegramId) },
        include: { ignoredTasks: true },
    });
    if (!user?.accessToken)
        return;
    const auth = new googleapis_1.google.auth.OAuth2();
    auth.setCredentials({ access_token: user.accessToken });
    const classroom = googleapis_1.google.classroom({ version: 'v1', auth });
    try {
        const courseRes = await classroom.courses.get({ id: courseId });
        const courseName = courseRes.data.name || 'Курс';
        const ignoredTasks = user.ignoredTasks || [];
        const ignoredIds = ignoredTasks.map((t) => String(t.taskId));
        const works = await classroom.courses.courseWork.list({ courseId });
        const allTasks = (works.data.courseWork || []).filter((t) => t.id && !ignoredIds.includes(t.id));
        if (allTasks.length === 0) {
            await ctx.editMessageText(`✅ Всі таски в **${courseName}** вже приховані або їх немає.`, {
                parse_mode: 'Markdown',
                ...telegraf_1.Markup.inlineKeyboard([
                    [telegraf_1.Markup.button.callback('🔙 До списку курсів', 'ig_clist:0')],
                ]),
            });
            return;
        }
        const ITEMS_PER_PAGE = 5;
        const totalPages = Math.ceil(allTasks.length / ITEMS_PER_PAGE);
        const currentTasks = allTasks.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);
        const taskButtons = currentTasks.map((t) => [
            telegraf_1.Markup.button.callback(`❌ ${t.title?.substring(0, 30)}`, `ig_h:${String(t.id)}:${courseId}:${page}`),
        ]);
        const navRow = [];
        if (page > 0)
            navRow.push(telegraf_1.Markup.button.callback('⬅️', `ig_c:${courseId}:${page - 1}`));
        navRow.push(telegraf_1.Markup.button.callback(`${page + 1} / ${totalPages}`, 'ignore_noop'));
        if (page < totalPages - 1)
            navRow.push(telegraf_1.Markup.button.callback('➡️', `ig_c:${courseId}:${page + 1}`));
        const keyboard = [
            ...taskButtons,
            ...(navRow.length > 0 ? [navRow] : []),
            [
                telegraf_1.Markup.button.callback('🔙 До курсів', 'ig_clist:0'),
                telegraf_1.Markup.button.callback('🏠 Головне меню', 'refresh_tasks'),
            ],
        ];
        await ctx.editMessageText(`📚 **${courseName}**\nВибери таску для приховування:`, {
            parse_mode: 'Markdown',
            ...telegraf_1.Markup.inlineKeyboard(keyboard),
        });
    }
    catch {
        await ctx.answerCbQuery?.('❌ Помилка завантаження тасок');
    }
};
exports.showCourseTasks = showCourseTasks;
const handleHideTask = async (ctx, taskId, courseId, page) => {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId)
        return;
    const user = await prisma_client_1.prisma.user.findFirst({
        where: { telegramId: BigInt(telegramId) },
    });
    if (user) {
        try {
            await prisma_client_1.prisma.ignoredTask.upsert({
                where: {
                    taskId_userId: {
                        taskId: taskId,
                        userId: user.id,
                    },
                },
                update: {},
                create: {
                    taskId: taskId,
                    userId: user.id,
                },
            });
        }
        catch (e) {
            console.log('Таска вже в ігнорі, все ок', e);
        }
        await ctx.answerCbQuery?.('Приховано! 🥷');
        return (0, exports.showCourseTasks)(ctx, courseId, page);
    }
};
exports.handleHideTask = handleHideTask;
//# sourceMappingURL=ignore-logic.js.map