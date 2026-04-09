import { Injectable } from '@nestjs/common';
import { PrismaClient, User } from '@prisma/client'; // Додали імпорт типу User

@Injectable()
export class UsersService {
  private prisma = new PrismaClient();

  async findOrCreateUser(userData: {
    email: string;
    firstName: string;
    lastName: string;
    picture: string;
    accessToken: string;
    refreshToken?: string;
  }) {
    const fullName = `${userData.firstName} ${userData.lastName}`.trim();

    return await this.prisma.user.upsert({
      where: { email: userData.email },
      update: {
        accessToken: userData.accessToken,
        refreshToken: userData.refreshToken,
        firstName: userData.firstName,
        lastName: userData.lastName,
        name: fullName,
        picture: userData.picture,
      },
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
  }

  // --- ДОДАНІ НОВІ МЕТОДИ ---

  // 1. Шукаємо юзера за його поточним Access Token
  async findByAccessToken(accessToken: string): Promise<User | null> {
    return await this.prisma.user.findFirst({
      where: { accessToken: accessToken },
    });
  }

  // 2. Оновлюємо Access Token після успішного рефрешу через Google
  async updateAccessToken(
    userId: string,
    newAccessToken: string,
  ): Promise<User> {
    return await this.prisma.user.update({
      where: { id: userId },
      data: { accessToken: newAccessToken },
    });
  }

  async updateTelegramCode(userId: string, code: string) {
    return await this.prisma.user.update({
      where: { id: userId },
      data: { telegramConnectCode: code },
    });
  }
}
