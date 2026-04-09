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
        accessToken: string | null;
        firstName: string | null;
        lastName: string | null;
        name: string | null;
        picture: string | null;
        refreshToken: string | null;
        id: string;
        email: string;
        telegramConnectCode: string | null;
        telegramId: bigint | null;
        createdAt: Date;
        currentStreak: number;
        lastTaskClosedAt: Date | null;
        morningDigestTime: string;
        role: string;
        silentModeEnd: string;
        silentModeStart: string;
        totalXp: number;
    }>;
    findByAccessToken(accessToken: string): Promise<User | null>;
    updateAccessToken(userId: string, newAccessToken: string): Promise<User>;
    updateTelegramCode(userId: string, code: string): Promise<{
        accessToken: string | null;
        firstName: string | null;
        lastName: string | null;
        name: string | null;
        picture: string | null;
        refreshToken: string | null;
        id: string;
        email: string;
        telegramConnectCode: string | null;
        telegramId: bigint | null;
        createdAt: Date;
        currentStreak: number;
        lastTaskClosedAt: Date | null;
        morningDigestTime: string;
        role: string;
        silentModeEnd: string;
        silentModeStart: string;
        totalXp: number;
    }>;
}
