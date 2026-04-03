import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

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

    // Додаємо await, щоб заспокоїти ESLint (require-await)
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
}
