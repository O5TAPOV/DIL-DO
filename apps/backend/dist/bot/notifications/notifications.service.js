"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var NotificationsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const prisma_client_1 = require("../../prisma/prisma.client");
const bot_instance_1 = require("../bot-instance");
const googleapis_1 = require("googleapis");
const telegraf_1 = require("telegraf");
let NotificationsService = NotificationsService_1 = class NotificationsService {
    constructor() {
        this.logger = new common_1.Logger(NotificationsService_1.name);
        this.prisma = prisma_client_1.prisma;
        this.cooldowns = new Map();
    }
    async handleCron() {
        const now = new Date();
        const currentTime = now.toLocaleTimeString('uk-UA', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'Europe/Kyiv',
        });
        this.logger.log(`[Крон] Перевірка... Поточний час: ${currentTime}`);
        try {
            const usersToNotify = await this.prisma.user.findMany({
                where: {
                    morningDigestTime: currentTime,
                    telegramId: { not: null },
                    accessToken: { not: null },
                },
            });
            for (const user of usersToNotify) {
                this.logger.log(`Надсилаю дайджест для: ${user.name || user.telegramId?.toString() || 'Unknown'}`);
                await this.sendTasksUpdate(user.telegramId.toString(), user.accessToken, false);
            }
        }
        catch (error) {
            this.logger.error('Помилка при роботі крона:', error);
        }
    }
    formatDeadlineEmoji(task) {
        if (!task.dueDate || !task.dueDate.day || !task.dueDate.month)
            return '♾️';
        const day = String(task.dueDate.day).padStart(2, '0');
        const month = String(task.dueDate.month).padStart(2, '0');
        return `⏳ ${day}.${month}`;
    }
    truncateText(text, maxLength = 35) {
        if (!text)
            return 'Без назви';
        if (text.length <= maxLength)
            return text;
        return text.substring(0, maxLength - 3) + '...';
    }
    escapeHTML(text) {
        if (!text)
            return '';
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }
    async sendTasksUpdate(telegramId, accessToken, isManual = false) {
        const bot = (0, bot_instance_1.getBot)();
        if (!bot)
            return;
        try {
            const userRecord = await this.prisma.user.findFirst({
                where: { telegramId: BigInt(telegramId) },
                include: { ignoredTasks: true, ignoredCourses: true },
            });
            if (!userRecord || !userRecord.refreshToken)
                return;
            const auth = new googleapis_1.google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
            auth.setCredentials({ refresh_token: userRecord.refreshToken });
            await auth.refreshAccessToken();
            auth.on('tokens', (tokens) => {
                if (tokens.access_token) {
                    this.prisma.user
                        .update({
                        where: { telegramId: BigInt(telegramId) },
                        data: { accessToken: tokens.access_token },
                    })
                        .catch((err) => this.logger.error(`[DB ERROR] Refresh: ${err}`));
                }
            });
            const classroom = googleapis_1.google.classroom({ version: 'v1', auth });
            let coursesRes;
            try {
                const response = await classroom.courses.list({
                    courseStates: ['ACTIVE'],
                    studentId: 'me',
                });
                coursesRes = response;
            }
            catch (e) {
                const error = e;
                if (error.code === 401) {
                    this.logger.error(`[401] Токен юзера ${telegramId} протух.`);
                    if (isManual) {
                        await bot.telegram.sendMessage(telegramId, '🔑 <b>Сесія вичерпана.</b> Будь ласка, авторизуйтесь знову через /start.', { parse_mode: 'HTML' });
                    }
                    return;
                }
                throw e;
            }
            let courses = coursesRes.data.courses || [];
            const ignoredCourseIds = userRecord.ignoredCourses.map(c => c.courseId);
            courses = courses.filter(c => c.id && !ignoredCourseIds.includes(c.id));
            const coursesWithTasks = [];
            let totalTasksCount = 0;
            for (const course of courses) {
                try {
                    const courseId = course.id;
                    const worksRes = await classroom.courses.courseWork.list({
                        courseId,
                    });
                    const works = worksRes.data.courseWork || [];
                    const submissionsRes = await classroom.courses.courseWork.studentSubmissions.list({
                        courseId,
                        courseWorkId: '-',
                        userId: 'me',
                    });
                    const submissions = submissionsRes.data.studentSubmissions || [];
                    const completedTaskIds = submissions
                        .filter((s) => s.state === 'TURNED_IN' || s.state === 'RETURNED')
                        .map((s) => s.courseWorkId)
                        .filter((id) => !!id);
                    const ignoredTaskIds = userRecord.ignoredTasks.map((t) => t.taskId);
                    const filteredWorks = works.filter((t) => t.id &&
                        !ignoredTaskIds.includes(t.id) &&
                        !completedTaskIds.includes(t.id));
                    const upcomingTasks = filteredWorks.slice(0, 3);
                    if (upcomingTasks.length > 0) {
                        coursesWithTasks.push({
                            ...course,
                            upcomingTasks,
                        });
                        totalTasksCount += upcomingTasks.length;
                    }
                }
                catch (err) {
                    this.logger.error(`Помилка курсу ${course.name}: ${err instanceof Error ? err.message : String(err)}`);
                    continue;
                }
            }
            let treeMessage = '';
            if (coursesWithTasks.length === 0) {
                treeMessage = '🎉 <b>Усі хвости закриті!</b>';
            }
            else {
                for (let i = 0; i < coursesWithTasks.length; i++) {
                    const courseBlock = coursesWithTasks[i];
                    const isLastCourse = i === coursesWithTasks.length - 1;
                    const safeCourseName = this.escapeHTML(this.truncateText(courseBlock.name, 30));
                    let courseChunk = `${isLastCourse ? '┗' : '┣'} 🎓 <b>${safeCourseName}</b>\n`;
                    const linePrefix = isLastCourse ? '   ' : '┃ ';
                    courseBlock.upcomingTasks.forEach((task, tIdx) => {
                        const isLastTask = tIdx === courseBlock.upcomingTasks.length - 1;
                        const branch = isLastTask ? '┗' : '┣';
                        const safeTaskTitle = this.escapeHTML(this.truncateText(task.title, 25));
                        courseChunk += `${linePrefix}${branch} ${this.formatDeadlineEmoji(task)} | ${safeTaskTitle}\n`;
                    });
                    if (!isLastCourse)
                        courseChunk += `${linePrefix}\n`;
                    if ((treeMessage + courseChunk).length > 3500) {
                        treeMessage += `\n<i>...та ще частина курсів не влазила в ліміт</i>`;
                        break;
                    }
                    treeMessage += courseChunk;
                }
            }
            const header = isManual
                ? '🔄 <b>Твої актуальні хвости:</b>\n\n'
                : '🌅 <b>Ранковий дайджест:</b>\n\n';
            const footer = totalTasksCount > 0 ? `\n<i>Всього: ${totalTasksCount}</i>` : '';
            const keyboard = telegraf_1.Markup.inlineKeyboard([
                [telegraf_1.Markup.button.callback('Налаштувати ігнор 🙈', 'ig_clist:0')],
                [telegraf_1.Markup.button.callback('👤 Профіль', 'open_profile')],
            ]);
            await bot.telegram.sendMessage(telegramId, header + treeMessage + footer, {
                parse_mode: 'HTML',
                ...keyboard,
            });
        }
        catch (error) {
            this.logger.error(`[CRITICAL] Error for ${telegramId}: ${error}`);
        }
    }
    isSpamming(telegramId) {
        const now = Date.now();
        const lastUpdate = this.cooldowns.get(telegramId) || 0;
        if (now - lastUpdate < 30000)
            return true;
        this.cooldowns.set(telegramId, now);
        return false;
    }
};
exports.NotificationsService = NotificationsService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_MINUTE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], NotificationsService.prototype, "handleCron", null);
exports.NotificationsService = NotificationsService = NotificationsService_1 = __decorate([
    (0, common_1.Injectable)()
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map