import { User } from '@prisma/client';
export declare class UsersService {
    private prisma;
    findOrCreateUser(userData: {
        email: string;
        firstName: string;
        lastName: string;
        picture: string;
        accessToken: string;
        refreshToken?: string;
    }): Promise<{
        id: string;
        email: string;
        telegramConnectCode: string | null;
        telegramId: bigint | null;
        createdAt: Date;
        refreshToken: string | null;
        currentStreak: number;
        lastTaskClosedAt: Date | null;
        morningDigestTime: string;
        name: string | null;
        role: string;
        silentModeEnd: string;
        silentModeStart: string;
        totalXp: number;
        accessToken: string | null;
        firstName: string | null;
        lastName: string | null;
        picture: string | null;
    }>;
    findByAccessToken(accessToken: string): Promise<User | null>;
    updateAccessToken(userId: string, newAccessToken: string): Promise<User>;
    updateTelegramCode(userId: string, code: string): Promise<{
        id: string;
        email: string;
        telegramConnectCode: string | null;
        telegramId: bigint | null;
        createdAt: Date;
        refreshToken: string | null;
        currentStreak: number;
        lastTaskClosedAt: Date | null;
        morningDigestTime: string;
        name: string | null;
        role: string;
        silentModeEnd: string;
        silentModeStart: string;
        totalXp: number;
        accessToken: string | null;
        firstName: string | null;
        lastName: string | null;
        picture: string | null;
    }>;
}
