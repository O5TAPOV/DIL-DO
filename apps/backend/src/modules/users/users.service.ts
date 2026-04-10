import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client'; // Додали імпорт типу User
import { google } from 'googleapis';
import { prisma } from '../../prisma/prisma.client';

@Injectable()
export class UsersService {
  private prisma = prisma;

  async findOrCreateUser(userData: {
    email: string;
    firstName: string;
    lastName: string;
    picture: string;
    accessToken: string;
    refreshToken?: string;
  }) {
    const fullName = `${userData.firstName} ${userData.lastName}`.trim();

    console.log('[UsersService] findOrCreateUser called:');
    console.log('  email:', userData.email);
    console.log('  accessToken:', userData.accessToken ? 'YES' : 'NO');
    console.log('  refreshToken:', userData.refreshToken ? 'YES' : 'NO');

    // When refreshToken is undefined (e.g. Google did not return one on a
    // repeat login), we must NOT overwrite an existing token in the DB with
    // undefined — Prisma would silently skip the field on update, but being
    // explicit here makes the intent clear and guards against future changes.
    const updatePayload: Record<string, unknown> = {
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

    console.log(
      '[UsersService] upsert complete — DB refreshToken present:',
      result.refreshToken ? 'YES' : 'NO',
    );
    return result;
  }

  // --- ДОДАНІ НОВІ МЕТОДИ ---

  // 1. Шукаємо юзера за його поточним Access Token
  async findByAccessToken(accessToken: string): Promise<User | null> {
    if (!accessToken || accessToken === 'undefined' || accessToken === 'null') {
      console.warn('[UsersService] findByAccessToken: received empty or invalid token string');
      return null;
    }

    let user = await this.prisma.user.findFirst({
      where: { accessToken },
    });

    if (user) return user;

    console.log(`[UsersService] Token not found in DB, validating with Google... (Token start: ${accessToken.substring(0, 10)}...)`);

    try {
      // Використовуємо конструктор з ID/Secret для стабільності на проді
      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
      );
      
      oauth2Client.setCredentials({ access_token: accessToken });

      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      
      // Явно передаємо auth у виклик — це надійніше в деяких версіях googleapis
      const userInfo = await oauth2.userinfo.get({ auth: oauth2Client });

      if (userInfo.data.email) {
        user = await this.prisma.user.update({
          where: { email: userInfo.data.email },
          data: { accessToken },
        });
        console.log(`[UsersService] User re-linked by email: ${user.email}`);
        return user;
      }
    } catch (error: any) {
      const status = error.response?.status || error.status || error.code;
      console.error(`[UsersService] Google Token validation failed (Status: ${status}):`, error.message);
      
      if (status === 401) {
        console.warn('[UsersService] Token is definitively invalid or expired according to Google');
      }
    }

    return null;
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

  async hideCourse(userId: string, courseId: string) {
    return await this.prisma.ignoredCourse.upsert({
      where: {
        courseId_userId: { courseId, userId },
      },
      update: {},
      create: { courseId, userId },
    });
  }

  async unhideCourse(userId: string, courseId: string) {
    return await this.prisma.ignoredCourse.deleteMany({
      where: { courseId, userId },
    });
  }

  async getIgnoredCourses(userId: string) {
    const ignored = await this.prisma.ignoredCourse.findMany({
      where: { userId },
    });
    return ignored.map(ic => ic.courseId);
  }

  async hideTask(userId: string, taskId: string) {
    return await this.prisma.ignoredTask.upsert({
      where: {
        taskId_userId: { taskId, userId },
      },
      update: {},
      create: { taskId, userId },
    });
  }

  async unhideTask(userId: string, taskId: string) {
    return await this.prisma.ignoredTask.deleteMany({
      where: { taskId, userId },
    });
  }

  async getIgnoredTasks(userId: string) {
    const ignored = await this.prisma.ignoredTask.findMany({
      where: { userId },
    });
    return ignored.map(it => it.taskId);
  }
}
