"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const googleapis_1 = require("googleapis");
const prisma_client_1 = require("../../prisma/prisma.client");
let UsersService = class UsersService {
    constructor() {
        this.prisma = prisma_client_1.prisma;
    }
    async findOrCreateUser(userData) {
        const fullName = `${userData.firstName} ${userData.lastName}`.trim();
        console.log('[UsersService] findOrCreateUser called:');
        console.log('  email:', userData.email);
        console.log('  accessToken:', userData.accessToken ? 'YES' : 'NO');
        console.log('  refreshToken:', userData.refreshToken ? 'YES' : 'NO');
        const updatePayload = {
            accessToken: userData.accessToken,
            firstName: userData.firstName,
            lastName: userData.lastName,
            name: fullName,
            picture: userData.picture,
        };
        if (userData.refreshToken) {
            updatePayload.refreshToken = userData.refreshToken;
        }
        const result = await this.prisma.user.upsert({
            where: { email: userData.email },
            update: updatePayload,
            create: {
                email: userData.email,
                firstName: userData.firstName,
                lastName: userData.lastName,
                name: fullName,
                picture: userData.picture,
                accessToken: userData.accessToken,
                refreshToken: userData.refreshToken,
            },
        });
        console.log('[UsersService] upsert complete — DB refreshToken present:', result.refreshToken ? 'YES' : 'NO');
        return result;
    }
    async findByAccessToken(accessToken) {
        let user = await this.prisma.user.findFirst({
            where: { accessToken },
        });
        if (user)
            return user;
        try {
            const oauth2Client = new googleapis_1.google.auth.OAuth2();
            oauth2Client.setCredentials({ access_token: accessToken });
            const oauth2 = googleapis_1.google.oauth2({ version: 'v2', auth: oauth2Client });
            const userInfo = await oauth2.userinfo.get();
            if (userInfo.data.email) {
                user = await this.prisma.user.update({
                    where: { email: userInfo.data.email },
                    data: { accessToken },
                });
                console.log(`[UsersService] User re-linked by email: ${user.email}`);
                return user;
            }
        }
        catch (error) {
            console.error('[UsersService] Token validation failed:', error);
        }
        return null;
    }
    async updateAccessToken(userId, newAccessToken) {
        return await this.prisma.user.update({
            where: { id: userId },
            data: { accessToken: newAccessToken },
        });
    }
    async updateTelegramCode(userId, code) {
        return await this.prisma.user.update({
            where: { id: userId },
            data: { telegramConnectCode: code },
        });
    }
    async hideCourse(userId, courseId) {
        return await this.prisma.ignoredCourse.upsert({
            where: {
                courseId_userId: { courseId, userId },
            },
            update: {},
            create: { courseId, userId },
        });
    }
    async unhideCourse(userId, courseId) {
        return await this.prisma.ignoredCourse.deleteMany({
            where: { courseId, userId },
        });
    }
    async getIgnoredCourses(userId) {
        const ignored = await this.prisma.ignoredCourse.findMany({
            where: { userId },
        });
        return ignored.map(ic => ic.courseId);
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)()
], UsersService);
//# sourceMappingURL=users.service.js.map