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

    // Update user basic info
    const user = await this.prisma.user.upsert({
      where: { email: userData.email },
      update: {
        firstName: userData.firstName,
        lastName: userData.lastName,
        name: fullName,
        picture: userData.picture,
        // We still update these for backward compatibility during migration
        accessToken: userData.accessToken,
        refreshToken: userData.refreshToken || undefined,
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

    // Create or update GOOGLE account
    await this.prisma.account.upsert({
      where: {
        userId_provider_providerId: {
          userId: user.id,
          provider: 'GOOGLE',
          providerId: userData.email, // Using email as providerId for Google if sub is missing
        },
      },
      update: {
        accessToken: userData.accessToken,
        refreshToken: userData.refreshToken || undefined,
      },
      create: {
        userId: user.id,
        provider: 'GOOGLE',
        providerId: userData.email,
        accessToken: userData.accessToken,
        refreshToken: userData.refreshToken,
      },
    });

    return user;
  }

  async findByAppToken(appToken: string): Promise<User | null> {
    if (!appToken || appToken === 'undefined' || appToken === 'null')
      return null;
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
      this.logger.warn(
        'findByAccessToken: received empty or invalid token string',
      );
      return null;
    }

    let user = await this.prisma.user.findFirst({
      where: { accessToken },
    });

    if (user) return user;

    this.logger.log(
      `Token not found in DB, validating with Google... (Token start: ${accessToken.substring(0, 10)}...)`,
    );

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
      this.logger.error(
        `Google Token validation failed (Status: ${status}): ${error.message}`,
      );

      if (status === 401) {
        this.logger.warn(
          'Token is definitively invalid or expired according to Google',
        );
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

  async linkAccount(
    userId: string,
    data: {
      provider: string;
      providerId: string;
      instanceUrl?: string;
      accessToken?: string;
      login?: string;
      password?: string;
    },
  ) {
    this.logger.log(`Linking ${data.provider} account for user ${userId}`);
    const expiresAt =
      data.provider === 'CANVAS'
        ? new Date(Date.now() + 120 * 24 * 60 * 60 * 1000)
        : null;

    return await this.prisma.account.upsert({
      where: {
        userId_provider_providerId: {
          userId,
          provider: data.provider,
          providerId: data.providerId,
        },
      },
      update: {
        instanceUrl: data.instanceUrl,
        accessToken: data.accessToken,
        login: data.login,
        password: data.password,
        expiresAt,
      },
      create: {
        userId,
        provider: data.provider,
        providerId: data.providerId,
        instanceUrl: data.instanceUrl,
        accessToken: data.accessToken,
        login: data.login,
        password: data.password,
        expiresAt,
      },
    });
  }

  async deleteAccount(userId: string, provider: string, providerId: string) {
    this.logger.log(`Unlinking ${provider} account for user ${userId}`);
    return await this.prisma.account.deleteMany({
      where: {
        userId,
        provider,
        providerId,
      },
    });
  }

  async updateTelegramCode(userId: string, code: string) {
    return await this.prisma.user.update({
      where: { id: userId },
      data: { telegramConnectCode: code },
    });
  }

  async hideCourse(
    userId: string,
    courseId: string,
    provider: string = 'GOOGLE',
  ) {
    return await this.prisma.ignoredCourse.upsert({
      where: {
        courseId_userId_provider: { courseId, userId, provider },
      },
      update: {},
      create: { courseId, userId, provider },
    });
  }

  async unhideCourse(
    userId: string,
    courseId: string,
    provider: string = 'GOOGLE',
  ) {
    return await this.prisma.ignoredCourse.deleteMany({
      where: { courseId, userId, provider },
    });
  }

  async getIgnoredCourses(userId: string) {
    const ignored = await this.prisma.ignoredCourse.findMany({
      where: { userId },
    });
    return ignored.map((ic) => ic.courseId);
  }

  async hideTask(userId: string, taskId: string, provider: string = 'GOOGLE') {
    return await this.prisma.ignoredTask.upsert({
      where: {
        taskId_userId_provider: { taskId, userId, provider },
      },
      update: {},
      create: { taskId, userId, provider },
    });
  }

  async unhideTask(
    userId: string,
    taskId: string,
    provider: string = 'GOOGLE',
  ) {
    return await this.prisma.ignoredTask.deleteMany({
      where: { taskId, userId, provider },
    });
  }

  async getIgnoredTasks(userId: string) {
    const ignored = await this.prisma.ignoredTask.findMany({
      where: { userId },
    });
    return ignored.map((it) => it.taskId);
  }

  // Робота з метаданими курсів (кастомні коди тощо)
  async updateCourseMetadata(
    userId: string,
    courseId: string,
    provider: string,
    enrollmentCode?: string,
  ) {
    return await this.prisma.courseMetadata.upsert({
      where: {
        userId_courseId_provider: { userId, courseId, provider },
      },
      update: { enrollmentCode },
      create: { userId, courseId, provider, enrollmentCode },
    });
  }

  async getCourseMetadata(userId: string) {
    return await this.prisma.courseMetadata.findMany({
      where: { userId },
    });
  }

  // --- DEAL-DO XXL (Premium)  ---
  
  async upgradeToXXL(userId: string, durationDays: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;

    let currentEnd = user.subscriptionEndsAt ? new Date(user.subscriptionEndsAt) : new Date();
    if (currentEnd < new Date()) currentEnd = new Date(); // Якщо закінчився, рахуємо від зараз

    const newEnd = new Date(currentEnd.getTime() + durationDays * 24 * 60 * 60 * 1000);

    return await this.prisma.user.update({
      where: { id: userId },
      data: {
        subscriptionPlan: 'XXL',
        subscriptionEndsAt: newEnd,
      },
    });
  }

  async hasActiveSubscription(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return false;
    
    if (user.subscriptionPlan !== 'XXL') return false;
    if (user.subscriptionEndsAt && user.subscriptionEndsAt > new Date()) return true;
    
    return false;
  }
}
