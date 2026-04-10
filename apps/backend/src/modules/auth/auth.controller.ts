import {
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
  Headers,
  Query,
  Param,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';
import { google } from 'googleapis';
import * as crypto from 'crypto';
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
  id: string;
  title: string;
  dueDate: string | null;
  isOverdue: boolean;
  isToday: boolean;
  link: string;
}

interface CourseDetail {
  id: string;
  name: string;
  teacherName: string;
  completed: number;
  total: number;
  progress: number;
  upcomingTasks: TaskDetail[];
  hiddenTasks: TaskDetail[];
}

interface InternalCourseStats {
  id: string;
  name: string;
  teacherName: string;
  completed: number;
  total: number;
  deadlines: number;
  tasks: TaskDetail[];
  hiddenTasks: TaskDetail[];
}

interface StatsData {
  courses: number;
  deadlines: number;
  efficiency: number;
  detailedCourses: CourseDetail[];
  hiddenCourses: { id: string; name: string }[];
}

@Controller('auth')
export class AuthController {
  constructor(private readonly usersService: UsersService) {}

  private statsCache = new Map<
    string,
    { data: StatsData; timestamp: number }
  >();
  private CACHE_TTL = 2 * 60 * 1000;

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req: GoogleRequest, @Res() res: Response) {
    const { user } = req;

    console.log('[Auth] googleAuthRedirect — passport user received:');
    console.log('  email:', user?.email ?? 'MISSING');
    console.log('  accessToken:', user?.accessToken ? 'YES' : 'NO');
    console.log('  refreshToken:', user?.refreshToken ? 'YES' : 'NO');

    await this.usersService.findOrCreateUser({
      email: user.email,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      picture: user.picture || '',
      accessToken: user.accessToken,
      refreshToken: user.refreshToken,
    });

    const userName = user.firstName || user.lastName || 'Друже';
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const frontendUrl = `${baseUrl}/dashboard?token=${user.accessToken}&name=${encodeURIComponent(userName)}`;

    return res.redirect(frontendUrl);
  }

  @Get('stats')
  async getStats(
    @Headers('authorization') authHeader: string,
    @Query('force') force?: string,
  ) {
    const token = authHeader?.split(' ')[1];
    if (!token) throw new UnauthorizedException('No token provided');

    const cached = this.statsCache.get(token);
    if (
      cached &&
      Date.now() - cached.timestamp < this.CACHE_TTL &&
      force !== 'true'
    ) {
      return cached.data;
    }

    const user = await this.usersService.findByAccessToken(token);
    if (!user) throw new UnauthorizedException('User not found');

    const auth = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    );

    // Встановлюємо ЛИШЕ access_token.
    // Ми навмисне не передаємо refresh_token, щоб Google API не оновлював токен
    // мовчки "під капотом". Якщо токен прострочений, запит впаде з 401,
    // фронтенд це перехопить і викличе наш /auth/refresh для синхронізованого оновлення.
    auth.setCredentials({ access_token: token });

    try {
      const classroom = google.classroom({ version: 'v1', auth });

      const coursesRes = await classroom.courses.list({
        courseStates: ['ACTIVE'],
      });
      const allCourses = coursesRes.data.courses || [];
      const ignoredCourseIds = await this.usersService.getIgnoredCourses(user.id);
      const ignoredTaskIds = await this.usersService.getIgnoredTasks(user.id);
      
      const courses = allCourses.filter(c => c.id && !ignoredCourseIds.includes(c.id));
      const hiddenCoursesList = allCourses.filter(c => c.id && ignoredCourseIds.includes(c.id)).map(c => ({ id: c.id!, name: c.name || 'Курс' }));

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const courseDataPromises = courses.map(
        async (course): Promise<InternalCourseStats | null> => {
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
              'Викладач';

            const upcomingTasks: TaskDetail[] = [];
            const hiddenTasks: TaskDetail[] = [];
            let courseDeadlines = 0;
            let visibleTasksCount = 0;

            assignments.forEach((work) => {
              const submission = submissions.find(
                (s) => s.courseWorkId === work.id,
              );
              const isDone =
                submission?.state === 'TURNED_IN' ||
                submission?.state === 'RETURNED';
              if (isDone) return;

              const isIgnored = ignoredTaskIds.includes(work.id || '');

              let isToday = false;
              let isOverdue = false;
              let dueDateString: string | null = null;

              if (work.dueDate?.day) {
                const d = new Date(
                  work.dueDate.year!,
                  work.dueDate.month! - 1,
                  work.dueDate.day,
                );
                d.setHours(0, 0, 0, 0);
                isToday = d.getTime() === today.getTime();
                isOverdue = d.getTime() < today.getTime();
                dueDateString = `${work.dueDate.day}.${work.dueDate.month}`;
                if (isToday) courseDeadlines++;
              }

              const task: TaskDetail = {
                id: work.id || '',
                title: work.title || 'Без назви',
                dueDate: dueDateString,
                isOverdue,
                isToday,
                link: work.alternateLink || '',
              };

              if (isIgnored) {
                hiddenTasks.push(task);
              } else {
                upcomingTasks.push(task);
                visibleTasksCount++;
              }
            });

            const completedCount = submissions.filter(
              (s) => s.state === 'TURNED_IN' || s.state === 'RETURNED',
            ).length;

            return {
              id: course.id,
              name: course.name || 'Курс',
              teacherName,
              completed: completedCount,
              total: visibleTasksCount + completedCount,
              deadlines: courseDeadlines,
              tasks: upcomingTasks,
              hiddenTasks,
            };
          } catch {
            // ESLint fixed: прибрали _err
            return null;
          }
        },
      );

      const results = (await Promise.all(courseDataPromises)).filter(
        (res): res is InternalCourseStats => res !== null,
      );

      let totalAssignments = 0,
        totalCompleted = 0,
        totalDeadlines = 0;
      const detailedCourses: CourseDetail[] = [];

      results.forEach((res) => {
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
          hiddenTasks: res.hiddenTasks,
        });
      });

      const responseData: StatsData = {
        courses: courses.length,
        deadlines: totalDeadlines,
        efficiency:
          totalAssignments > 0
            ? Math.round((totalCompleted / totalAssignments) * 100)
            : 0,
        detailedCourses,
        hiddenCourses: hiddenCoursesList,
      };

      this.statsCache.set(token, { data: responseData, timestamp: Date.now() });
      return responseData;
    } catch (error: unknown) {
      console.error('Classroom API Error:', error);
      
      const errObj = error as any;
      const status = errObj?.status || errObj?.response?.status || errObj?.code;

      if (status == 401) {
        throw new UnauthorizedException('Google session expired');
      }

      throw new HttpException(
        errObj?.message || 'Internal Server Error fetching Google Classroom via Prisma/Auth',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('refresh')
  async refreshToken(@Headers('authorization') authHeader: string) {
    const oldAccessToken = authHeader?.split(' ')[1];
    if (!oldAccessToken) throw new UnauthorizedException();

    const user = await this.usersService.findByAccessToken(oldAccessToken);
    if (!user || !user.refreshToken)
      throw new UnauthorizedException('No refresh token');

    try {
      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
      );
      oauth2Client.setCredentials({ refresh_token: user.refreshToken });

      const { credentials } = await oauth2Client.refreshAccessToken();
      if (!credentials.access_token) throw new Error();

      await this.usersService.updateAccessToken(
        user.id,
        credentials.access_token,
      );
      return { accessToken: credentials.access_token };
    } catch {
      // ESLint fixed: прибрали _error
      throw new UnauthorizedException('Refresh failed');
    }
  }

  @Get('telegram-link')
  async getTelegramLink(@Headers('authorization') authHeader: string) {
    const token = authHeader?.split(' ')[1];
    console.log(
      '[Telegram] Request for link with token:',
      token?.substring(0, 10) + '...',
    );

    if (!token) return { link: null };

    try {
      const user = await this.usersService.findByAccessToken(token);
      if (!user) throw new UnauthorizedException('User not found');

      const connectCode = crypto.randomBytes(8).toString('hex');
      await this.usersService.updateTelegramCode(user.id, connectCode);

      return { link: `https://t.me/DilDo_ControlBot?start=${connectCode}` };
    } catch {
      return { error: 'Failed to generate link' };
    }
  }

  @Post('courses/:id/hide')
  async hideCourse(@Headers('authorization') authHeader: string, @Param('id') courseId: string) {
    const token = authHeader?.split(' ')[1];
    if (!token) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAccessToken(token);
    if (!user) throw new UnauthorizedException('User not found');

    await this.usersService.hideCourse(user.id, courseId);
    return { success: true };
  }

  @Post('courses/:id/unhide')
  async unhideCourse(@Headers('authorization') authHeader: string, @Param('id') courseId: string) {
    const token = authHeader?.split(' ')[1];
    if (!token) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAccessToken(token);
    if (!user) throw new UnauthorizedException('User not found');

    await this.usersService.unhideCourse(user.id, courseId);
    return { success: true };
  }

  @Post('tasks/:id/hide')
  async hideTask(@Headers('authorization') authHeader: string, @Param('id') taskId: string) {
    const token = authHeader?.split(' ')[1];
    if (!token) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAccessToken(token);
    if (!user) throw new UnauthorizedException('User not found');

    await this.usersService.hideTask(user.id, taskId);
    return { success: true };
  }

  @Post('tasks/:id/unhide')
  async unhideTask(@Headers('authorization') authHeader: string, @Param('id') taskId: string) {
    const token = authHeader?.split(' ')[1];
    if (!token) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAccessToken(token);
    if (!user) throw new UnauthorizedException('User not found');

    await this.usersService.unhideTask(user.id, taskId);
    return { success: true };
  }
}
