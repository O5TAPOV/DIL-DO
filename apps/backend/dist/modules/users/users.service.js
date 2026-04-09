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
const client_1 = require("@prisma/client");
let UsersService = class UsersService {
    constructor() {
        this.prisma = new client_1.PrismaClient();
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
        const user = await this.prisma.user.findFirst({
            where: { accessToken: accessToken },
        });
        console.log('[UsersService] findByAccessToken result:');
        console.log('  user found:', user ? 'YES' : 'NO');
        if (user) {
            console.log('  refreshToken in DB:', user.refreshToken ? 'YES' : 'NO');
        }
        return user;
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
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)()
], UsersService);
//# sourceMappingURL=users.service.js.map