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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const passport_1 = require("@nestjs/passport");
const googleapis_1 = require("googleapis");
const crypto = require("crypto");
const users_service_1 = require("../users/users.service");
let AuthController = class AuthController {
    constructor(usersService) {
        this.usersService = usersService;
        this.statsCache = new Map();
        this.CACHE_TTL = 2 * 60 * 1000;
    }
    googleAuth() { }
    async googleAuthRedirect(req, res) {
        const { user } = req;
        console.log('[Auth] googleAuthRedirect — passport user received:');
        console.log('  email:', user?.email ?? 'MISSING');
        console.log('  accessToken:', user?.accessToken ? 'YES' : 'NO');
        console.log('  refreshToken:', user?.refreshToken ? 'YES' : 'NO');
        await this.usersService.findOrCreateUser({
            email: user.email,
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            picture: user.picture || '',
            accessToken: user.accessToken,
            refreshToken: user.refreshToken,
        });
        const userName = user.firstName || user.lastName || 'Друже';
        const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const frontendUrl = `${baseUrl}/dashboard?token=${user.accessToken}&name=${encodeURIComponent(userName)}`;
        return res.redirect(frontendUrl);
    }
    async getStats(authHeader, force) {
        const token = authHeader?.split(' ')[1];
        if (!token)
            throw new common_1.UnauthorizedException('No token provided');
        const cached = this.statsCache.get(token);
        if (cached &&
            Date.now() - cached.timestamp < this.CACHE_TTL &&
            force !== 'true') {
            return cached.data;
        }
        const user = await this.usersService.findByAccessToken(token);
        if (!user)
            throw new common_1.UnauthorizedException('User not found');
        const auth = new googleapis_1.google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
        auth.setCredentials({ access_token: token });
        try {
            const classroom = googleapis_1.google.classroom({ version: 'v1', auth });
            const coursesRes = await classroom.courses.list({
                courseStates: ['ACTIVE'],
            });
            const allCourses = coursesRes.data.courses || [];
            const ignoredCourseIds = await this.usersService.getIgnoredCourses(user.id);
            const courses = allCourses.filter(c => c.id && !ignoredCourseIds.includes(c.id));
            const hiddenCoursesList = allCourses.filter(c => c.id && ignoredCourseIds.includes(c.id)).map(c => ({ id: c.id, name: c.name || 'Курс' }));
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const courseDataPromises = courses.map(async (course) => {
                if (!course.id)
                    return null;
                try {
                    const [workRes, subRes, teachersRes] = await Promise.all([
                        classroom.courses.courseWork.list({ courseId: course.id }),
                        classroom.courses.courseWork.studentSubmissions.list({
                            courseId: course.id,
                            courseWorkId: '-',
                            userId: 'me',
                        }),
                        classroom.courses.teachers.list({ courseId: course.id }),
                    ]);
                    const assignments = workRes.data.courseWork || [];
                    const submissions = subRes.data.studentSubmissions || [];
                    const teacherName = teachersRes.data.teachers?.[0]?.profile?.name?.fullName ||
                        'Викладач';
                    const upcomingTasks = [];
                    let courseDeadlines = 0;
                    assignments.forEach((work) => {
                        const submission = submissions.find((s) => s.courseWorkId === work.id);
                        const isDone = submission?.state === 'TURNED_IN' ||
                            submission?.state === 'RETURNED';
                        if (isDone)
                            return;
                        let isToday = false;
                        let isOverdue = false;
                        let dueDateString = null;
                        if (work.dueDate?.day) {
                            const d = new Date(work.dueDate.year, work.dueDate.month - 1, work.dueDate.day);
                            d.setHours(0, 0, 0, 0);
                            isToday = d.getTime() === today.getTime();
                            isOverdue = d.getTime() < today.getTime();
                            dueDateString = `${work.dueDate.day}.${work.dueDate.month}`;
                            if (isToday)
                                courseDeadlines++;
                        }
                        upcomingTasks.push({
                            title: work.title || 'Без назви',
                            dueDate: dueDateString,
                            isOverdue,
                            isToday,
                            link: work.alternateLink || '',
                        });
                    });
                    const completedCount = submissions.filter((s) => s.state === 'TURNED_IN' || s.state === 'RETURNED').length;
                    return {
                        id: course.id,
                        name: course.name || 'Курс',
                        teacherName,
                        completed: completedCount,
                        total: assignments.length,
                        deadlines: courseDeadlines,
                        tasks: upcomingTasks,
                    };
                }
                catch {
                    return null;
                }
            });
            const results = (await Promise.all(courseDataPromises)).filter((res) => res !== null);
            let totalAssignments = 0, totalCompleted = 0, totalDeadlines = 0;
            const detailedCourses = [];
            results.forEach((res) => {
                totalAssignments += res.total;
                totalCompleted += res.completed;
                totalDeadlines += res.deadlines;
                detailedCourses.push({
                    id: res.id,
                    name: res.name,
                    teacherName: res.teacherName,
                    completed: res.completed,
                    total: res.total,
                    progress: res.total > 0 ? Math.round((res.completed / res.total) * 100) : 0,
                    upcomingTasks: res.tasks,
                });
            });
            const responseData = {
                courses: courses.length,
                deadlines: totalDeadlines,
                efficiency: totalAssignments > 0
                    ? Math.round((totalCompleted / totalAssignments) * 100)
                    : 0,
                detailedCourses,
                hiddenCourses: hiddenCoursesList,
            };
            this.statsCache.set(token, { data: responseData, timestamp: Date.now() });
            return responseData;
        }
        catch (error) {
            console.error('Classroom API Error:', error);
            const errObj = error;
            const status = errObj?.status || errObj?.response?.status || errObj?.code;
            if (status == 401) {
                throw new common_1.UnauthorizedException('Google session expired');
            }
            throw new common_1.HttpException(errObj?.message || 'Internal Server Error fetching Google Classroom via Prisma/Auth', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async refreshToken(authHeader) {
        const oldAccessToken = authHeader?.split(' ')[1];
        if (!oldAccessToken)
            throw new common_1.UnauthorizedException();
        const user = await this.usersService.findByAccessToken(oldAccessToken);
        if (!user || !user.refreshToken)
            throw new common_1.UnauthorizedException('No refresh token');
        try {
            const oauth2Client = new googleapis_1.google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
            oauth2Client.setCredentials({ refresh_token: user.refreshToken });
            const { credentials } = await oauth2Client.refreshAccessToken();
            if (!credentials.access_token)
                throw new Error();
            await this.usersService.updateAccessToken(user.id, credentials.access_token);
            return { accessToken: credentials.access_token };
        }
        catch {
            throw new common_1.UnauthorizedException('Refresh failed');
        }
    }
    async getTelegramLink(authHeader) {
        const token = authHeader?.split(' ')[1];
        console.log('[Telegram] Request for link with token:', token?.substring(0, 10) + '...');
        if (!token)
            return { link: null };
        try {
            const user = await this.usersService.findByAccessToken(token);
            if (!user)
                throw new common_1.UnauthorizedException('User not found');
            const connectCode = crypto.randomBytes(8).toString('hex');
            await this.usersService.updateTelegramCode(user.id, connectCode);
            return { link: `https://t.me/DilDo_ControlBot?start=${connectCode}` };
        }
        catch {
            return { error: 'Failed to generate link' };
        }
    }
    async hideCourse(authHeader, courseId) {
        const token = authHeader?.split(' ')[1];
        if (!token)
            throw new common_1.UnauthorizedException('No token');
        const user = await this.usersService.findByAccessToken(token);
        if (!user)
            throw new common_1.UnauthorizedException('User not found');
        await this.usersService.hideCourse(user.id, courseId);
        return { success: true };
    }
    async unhideCourse(authHeader, courseId) {
        const token = authHeader?.split(' ')[1];
        if (!token)
            throw new common_1.UnauthorizedException('No token');
        const user = await this.usersService.findByAccessToken(token);
        if (!user)
            throw new common_1.UnauthorizedException('User not found');
        await this.usersService.unhideCourse(user.id, courseId);
        return { success: true };
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, common_1.Get)('google'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('google')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "googleAuth", null);
__decorate([
    (0, common_1.Get)('google/callback'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('google')),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "googleAuthRedirect", null);
__decorate([
    (0, common_1.Get)('stats'),
    __param(0, (0, common_1.Headers)('authorization')),
    __param(1, (0, common_1.Query)('force')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getStats", null);
__decorate([
    (0, common_1.Get)('refresh'),
    __param(0, (0, common_1.Headers)('authorization')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "refreshToken", null);
__decorate([
    (0, common_1.Get)('telegram-link'),
    __param(0, (0, common_1.Headers)('authorization')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getTelegramLink", null);
__decorate([
    (0, common_1.Post)('courses/:id/hide'),
    __param(0, (0, common_1.Headers)('authorization')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "hideCourse", null);
__decorate([
    (0, common_1.Post)('courses/:id/unhide'),
    __param(0, (0, common_1.Headers)('authorization')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "unhideCourse", null);
exports.AuthController = AuthController = __decorate([
    (0, common_1.Controller)('auth'),
    __metadata("design:paramtypes", [users_service_1.UsersService])
], AuthController);
//# sourceMappingURL=auth.controller.js.map