import {
  Controller,
  Get,
  Req,
  Res,
  UseGuards,
  Headers,
  Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';
import { google } from 'googleapis';
import * as crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { UsersService } from '../users/users.service';

interface GoogleRequest {
  user: {
    email: string;
    firstName?: string;
    lastName?: string;
    picture?: string;
    accessToken: string;
    refreshToken: string;
  };
}

interface TaskDetail {
  title: string;
  dueDate: string | null; // ДОЗВОЛИЛИ NULL
  isOverdue: boolean;
  isToday: boolean;
  link: string; // ДОДАЛИ ПОСИЛАННЯ
}

interface CourseDetail {
  id: string;
  name: string;
  teacherName: string;
  completed: number;
  total: number;
  progress: number;
  upcomingTasks: TaskDetail[];
}

interface StatsData {
  courses: number;
  deadlines: number;
  efficiency: number;
  detailedCourses: CourseDetail[];
}

@Controller('auth')
export class AuthController {
  constructor(private readonly usersService: UsersService) {} // ДОДАЛИ ІНЖЕКЦІЮ
  private statsCache = new Map<
    string,
    { data: StatsData; timestamp: number }
  >();
  private CACHE_TTL = 2 * 60 * 1000; // 2 хвилини кешу

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req: GoogleRequest, @Res() res: Response) {
    const { user } = req;

    // Зберігаємо юзера в базу
    await this.usersService.findOrCreateUser({
      email: user.email,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      picture: user.picture || '',
      accessToken: user.accessToken,
      refreshToken: user.refreshToken,
    });

    const userName = user.firstName || user.lastName || 'Друже';

    // БЕРЕМО URL З ENV АБО ЛОКАЛХОСТ
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    // Формуємо фінальне посилання з токеном та ім'ям
    const frontendUrl = `${baseUrl}/dashboard?token=${user.accessToken}&name=${encodeURIComponent(userName)}`;

    return res.redirect(frontendUrl);
  }

  @Get('stats')
  async getStats(
    @Headers('authorization') authHeader: string,
    @Query('force') force?: string,
  ) {
    const token = authHeader?.split(' ')[1];
    if (!token)
      return { courses: 0, deadlines: 0, efficiency: 0, detailedCourses: [] };

    const cached = this.statsCache.get(token);
    if (
      cached &&
      Date.now() - cached.timestamp < this.CACHE_TTL &&
      force !== 'true'
    ) {
      console.log('--- КЕШ (Fast Mode ⚡️) ---');
      return cached.data;
    }

    const start = Date.now();
    try {
      const auth = new google.auth.OAuth2();
      auth.setCredentials({ access_token: token });
      const classroom = google.classroom({ version: 'v1', auth });

      const coursesRes = await classroom.courses.list({
        courseStates: ['ACTIVE'],
      });
      const courses = coursesRes.data.courses || [];

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const courseDataPromises = courses.map(async (course) => {
        if (!course.id) return null;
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

          const teacherName =
            teachersRes.data.teachers?.[0]?.profile?.name?.fullName ||
            'Викладач не вказаний';

          let courseDeadlines = 0;
          const upcomingTasks: TaskDetail[] = [];

          assignments.forEach((work) => {
            const submission = submissions.find(
              (s) => s.courseWorkId === work.id,
            );
            const isDone =
              submission?.state === 'TURNED_IN' ||
              submission?.state === 'RETURNED';

            if (isDone) return; // Ігноруємо здані

            let isToday = false;
            let isOverdue = false;
            let dueDateString: string | null = null; // ТУТ ТЕПЕР STRING АБО NULL

            if (work.dueDate?.day) {
              const dueDate = new Date(
                work.dueDate.year!,
                work.dueDate.month! - 1,
                work.dueDate.day,
              );
              dueDate.setHours(0, 0, 0, 0);

              isToday = dueDate.getTime() === today.getTime();
              isOverdue = dueDate.getTime() < today.getTime();
              dueDateString = `${work.dueDate.day}.${work.dueDate.month}`;

              if (isToday) courseDeadlines++;
            }

            // Додаємо завдання: і з датою, і без, плюс лінк
            upcomingTasks.push({
              title: work.title || 'Без назви',
              dueDate: dueDateString,
              isOverdue,
              isToday,
              link: work.alternateLink || '', // ДОДАНО ЛІНК
            });
          });

          const completedCount = submissions.filter(
            (s) => s.state === 'TURNED_IN' || s.state === 'RETURNED',
          ).length;

          return {
            id: course.id,
            name: course.name || 'Без назви',
            teacherName: teacherName,
            completed: completedCount,
            total: assignments.length,
            deadlines: courseDeadlines,
            tasks: upcomingTasks.sort((a, b) =>
              a.isOverdue === b.isOverdue ? 0 : a.isOverdue ? -1 : 1,
            ),
          };
        } catch (error) {
          console.error(`Error fetching data for course ${course.id}:`, error);
          return null;
        }
      });

      const results = await Promise.all(courseDataPromises);

      let totalAssignments = 0,
        totalCompleted = 0,
        totalDeadlines = 0;
      const detailedCourses: CourseDetail[] = [];

      results.forEach((res) => {
        if (res) {
          totalAssignments += res.total;
          totalCompleted += res.completed;
          totalDeadlines += res.deadlines;

          detailedCourses.push({
            id: res.id,
            name: res.name,
            teacherName: res.teacherName,
            completed: res.completed,
            total: res.total,
            progress:
              res.total > 0 ? Math.round((res.completed / res.total) * 100) : 0,
            upcomingTasks: res.tasks,
          });
        }
      });

      const responseData: StatsData = {
        courses: courses.length,
        deadlines: totalDeadlines,
        efficiency:
          totalAssignments > 0
            ? Math.round((totalCompleted / totalAssignments) * 100)
            : 0,
        // Сортування прибрали з бекенда, бо тепер ним керує фронтенд
        detailedCourses: detailedCourses,
      };

      this.statsCache.set(token, { data: responseData, timestamp: Date.now() });
      console.log(`--- ОБРОБЛЕНО: ${Date.now() - start}ms ---`);

      return responseData;
    } catch (error) {
      console.error('Classroom API Error:', error);
      return { courses: 0, deadlines: 0, efficiency: 0, detailedCourses: [] };
    }
  }

  @Get('refresh')
  async refreshToken(@Headers('authorization') authHeader: string) {
    const oldAccessToken = authHeader?.split(' ')[1];
    if (!oldAccessToken) {
      return { error: 'No token provided' }; // Тут краще кидати HttpException(401), але для початку піде і так
    }

    // 1. Шукаємо юзера за старим (навіть простроченим) accessToken
    // ВАЖЛИВО: Тобі треба буде додати цей метод у UsersService!
    const user = await this.usersService.findByAccessToken(oldAccessToken);

    if (!user || !user.refreshToken) {
      return { error: 'User or refresh token not found. Please login again.' };
    }

    try {
      // 2. Налаштовуємо клієнт Google
      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
      );

      // 3. Віддаємо йому наш refreshToken з бази
      oauth2Client.setCredentials({
        refresh_token: user.refreshToken,
      });

      // 4. Просимо Google магічним чином оновити токени
      const { credentials } = await oauth2Client.refreshAccessToken();

      // --- ДОДАЄМО ЦЮ ПЕРЕВІРКУ ТУТ ---
      if (!credentials.access_token) {
        throw new Error('Google failed to provide a new access token');
      }
      // -------------------------------

      // 5. Оновлюємо новий accessToken в базі даних
      await this.usersService.updateAccessToken(
        user.id,
        credentials.access_token, // Тепер TS спокійний, бо ми перевірили його вище
      );

      // 6. Віддаємо новий токен на фронтенд
      return { accessToken: credentials.access_token };
    } catch (error) {
      console.error('Failed to refresh token via Google:', error);
      return { error: 'Failed to refresh token' };
    }
  }

  @Get('telegram-link')
  async getTelegramLink(@Headers('authorization') authHeader: string) {
    const token = authHeader?.split(' ')[1];
    if (!token) return { link: null };

    const prisma = new PrismaClient(); // Або використовуй this.prisma, якщо вона заінжекчена

    try {
      // 1. Отримуємо email користувача через Google API
      const auth = new google.auth.OAuth2();
      auth.setCredentials({ access_token: token });
      const oauth2 = google.oauth2({ version: 'v2', auth });
      const userInfo = await oauth2.userinfo.get();
      const email = userInfo.data.email;

      if (!email) {
        return { error: 'Unable to retrieve user email' };
      }

      // 2. Знаходимо юзера по email
      const user = await prisma.user.findFirst({
        where: { email: email },
      });

      if (!user) {
        console.log('Юзера в базі немає!');
        return { error: 'User not found' }; // Щоб фронт не висів вічно
      }

      // 2. Генеруємо унікальний код для підключення
      const connectCode = crypto.randomBytes(8).toString('hex');

      // 3. Зберігаємо код в базу
      await prisma.user.update({
        where: { id: user.id },
        data: { telegramConnectCode: connectCode },
      });

      // 4. Формуємо посилання (заміни DilDoControlBot на свій юзернейм)
      const botUsername = 'DilDo_ControlBot';
      const link = `https://t.me/${botUsername}?start=${connectCode}`;

      return { link };
    } catch (error) {
      console.error('Telegram link error:', error);
      return { error: 'Failed to generate link' };
    }
  }
}
