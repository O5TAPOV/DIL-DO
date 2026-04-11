import { Injectable, Logger } from '@nestjs/common';
import { User } from '@prisma/client';
import { google } from 'googleapis';
import { prisma } from '../../prisma/prisma.client';
import * as crypto from 'crypto';

@Injectable()
export class UsersService {
  private prisma = prisma;
  private readonly logger = new Logger(UsersService.name);

  async findOrCreateUser(userData: {
    email: string;
    firstName: string;
    lastName: string;
    picture: string;
    accessToken: string;
    refreshToken?: string;
  }) {
    const fullName = `${userData.firstName} ${userData.lastName}`.trim();

    this.logger.log(`findOrCreateUser called for: ${userData.email}`);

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

    this.logger.log(`upsert complete — DB refreshToken present: ${result.refreshToken ? 'YES' : 'NO'}`);
    return result;
  }

  async findByAppToken(appToken: string): Promise<User | null> {
    if (!appToken || appToken === 'undefined' || appToken === 'null') return null;
    return await this.prisma.user.findFirst({ where: { appToken } });
  }

  async generateAppToken(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    await this.prisma.user.update({
      where: { id: userId },
      data: { appToken: token },
    });
    return token;
  }

  async findByAccessToken(accessToken: string): Promise<User | null> {
    if (!accessToken || accessToken === 'undefined' || accessToken === 'null') {
      this.logger.warn('findByAccessToken: received empty or invalid token string');
      return null;
    }

    let user = await this.prisma.user.findFirst({
      where: { accessToken },
    });

    if (user) return user;

    this.logger.log(`Token not found in DB, validating with Google... (Token start: ${accessToken.substring(0, 10)}...)`);

    try {
      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
      );
      
      oauth2Client.setCredentials({ access_token: accessToken });

      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const userInfo = await oauth2.userinfo.get({ auth: oauth2Client });

      if (userInfo.data.email) {
        user = await this.prisma.user.update({
          where: { email: userInfo.data.email },
          data: { accessToken },
        });
        this.logger.log(`User re-linked by email: ${user.email}`);
        return user;
      }
    } catch (error: any) {
      const status = error.response?.status || error.status || error.code;
      this.logger.error(`Google Token validation failed (Status: ${status}): ${error.message}`);
      
      if (status === 401) {
        this.logger.warn('Token is definitively invalid or expired according to Google');
      }
    }

    return null;
  }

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
