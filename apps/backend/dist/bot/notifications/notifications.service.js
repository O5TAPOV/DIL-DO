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
const client_1 = require("@prisma/client");
const bot_instance_1 = require("../bot-instance");
const googleapis_1 = require("googleapis");
const telegraf_1 = require("telegraf");
let NotificationsService = NotificationsService_1 = class NotificationsService {
    constructor() {
        this.logger = new common_1.Logger(NotificationsService_1.name);
        this.prisma = new client_1.PrismaClient();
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
    async sendTasksUpdate(telegramId, accessToken, isManual = false) {
        const bot = (0, bot_instance_1.getBot)();
        if (!bot)
            return;
        try {
            const userRecord = await this.prisma.user.findFirst({
                where: { telegramId: BigInt(telegramId) },
                include: { ignoredTasks: true },
            });
            if (!userRecord)
                return;
            const userName = userRecord.name || telegramId;
            const ignoredTasks = userRecord.ignoredTasks || [];
            const ignoredTaskIds = ignoredTasks.map((t) => t.taskId);
            const auth = new googleapis_1.google.auth.OAuth2();
            auth.setCredentials({ access_token: accessToken });
            const classroom = googleapis_1.google.classroom({ version: 'v1', auth });
            let coursesRes;
            try {
                const response = await classroom.courses.list({
                    courseStates: ['ACTIVE'],
                });
                coursesRes = response;
            }
            catch (e) {
                const errMsg = e instanceof Error ? e.message : String(e);
                this.logger.error(`[API ERROR] Немає доступу до курсів юзера ${userName}: ${errMsg}`);
                if (isManual) {
                    await bot.telegram.sendMessage(telegramId, '❌ Google Classroom не дає доступ до списку курсів. Можливо, термін дії авторизації вичерпано.');
                }
                return;
            }
            const courses = coursesRes.data.courses || [];
            const coursesWithTasks = [];
            let totalTasks = 0;
            for (const course of courses) {
                try {
                    const worksRes = await classroom.courses.courseWork.list({
                        courseId: course.id,
                    });
                    const works = worksRes.data.courseWork ||
                        [];
                    const filteredWorks = works.filter((task) => task.id && !ignoredTaskIds.includes(task.id));
                    const upcomingTasks = filteredWorks.slice(0, 3);
                    if (upcomingTasks.length > 0) {
                        coursesWithTasks.push({
                            ...course,
                            upcomingTasks,
                        });
                        totalTasks += upcomingTasks.length;
                    }
                }
                catch (e) {
                    const errMsg = e instanceof Error ? e.message : String(e);
                    this.logger.warn(`[SKIP] Курс "${course.name || 'Unknown'}" недоступний для ${userName}: ${errMsg}`);
                    continue;
                }
            }
            let treeMessage = '';
            if (coursesWithTasks.length === 0) {
                treeMessage = '🎉 *Усі хвости закриті!*';
            }
            else {
                coursesWithTasks.forEach((courseBlock, cIdx) => {
                    const isLastCourse = cIdx === coursesWithTasks.length - 1;
                    treeMessage += `${isLastCourse ? '┗' : '┣'} 🎓 *${this.truncateText(courseBlock.name, 30)}*\n`;
                    const linePrefix = isLastCourse ? '   ' : '┃ ';
                    courseBlock.upcomingTasks.forEach((task, tIdx) => {
                        const isLastTask = tIdx === courseBlock.upcomingTasks.length - 1;
                        const branch = isLastTask ? '┗' : '┣';
                        treeMessage += `${linePrefix}${branch} ${this.formatDeadlineEmoji(task)} | ${this.truncateText(task.title, 25)}\n`;
                    });
                    if (!isLastCourse)
                        treeMessage += `${linePrefix}\n`;
                });
            }
            const header = isManual
                ? '🔄 **Твої актуальні хвости:**\n\n'
                : '🌅 **Ранковий дайджест:**\n\n';
            const keyboard = telegraf_1.Markup.inlineKeyboard([
                [telegraf_1.Markup.button.callback('Налаштувати ігнор 🙈', 'ig_clist:0')],
                [telegraf_1.Markup.button.callback('👤 Профіль', 'open_profile')],
            ]);
            await bot.telegram.sendMessage(telegramId, header +
                treeMessage +
                (totalTasks > 0 ? `\n_Всього: ${totalTasks}_` : ''), { parse_mode: 'Markdown', ...keyboard });
        }
        catch (error) {
            this.logger.error(`[CRITICAL] Помилка відправки для ${telegramId}: ${error instanceof Error ? error.message : String(error)}`);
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