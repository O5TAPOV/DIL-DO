import {
  Controller,
  Get,
  Req,
  Res,
  UseGuards,
  Headers,
  Query,
  UnauthorizedException,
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
}

interface InternalCourseStats {
  id: string;
  name: string;
  teacherName: string;
  completed: number;
  total: number;
  deadlines: number;
  tasks: TaskDetail[];
}

interface StatsData {
  courses: number;
  deadlines: number;
  efficiency: number;
  detailedCourses: CourseDetail[];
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

    const auth = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    );

    auth.setCredentials({
      access_token: token,
      refresh_token: user?.refreshToken,
      expiry_date: 1, // Force expiry check: treat token as expired so we always validate
    });

    auth.on('tokens', (tokens) => {
      if (tokens.access_token && user) {
        console.log(
          '[Auth] Auto-refresh triggered via token event, updating DB...',
        );
        this.usersService
          .updateAccessToken(user.id, tokens.access_token)
          .catch((err) =>
            console.error('DB Update Error (Auto-refresh):', err),
          );
      }
    });

    // Proactively refresh the access token before making any API calls.
    // Setting expiry_date to 1 above ensures isTokenExpiring() returns true,
    // so refreshAccessToken() is always attempted when a refresh_token is present.
    if (user?.refreshToken) {
      try {
        console.log(
          '[Auth] Access token may be expired — attempting proactive refresh...',
        );
        const { credentials } = await auth.refreshAccessToken();
        console.log('[Auth] Token refreshed successfully.');

        auth.setCredentials(credentials);

        if (credentials.access_token && user) {
          await this.usersService
            .updateAccessToken(user.id, credentials.access_token)
            .catch((err) =>
              console.error('[Auth] DB Update Error (proactive refresh):', err),
            );
        }
      } catch (refreshErr) {
        console.error('[Auth] Proactive token refresh failed:', refreshErr);
        // Fall through and attempt the API call with the original token.
        // If it is truly expired the catch block below will surface a 401.
        auth.setCredentials({
          access_token: token,
          refresh_token: user.refreshToken,
        });
      }
    } else {
      console.log(
        '[Auth] No refresh token available — using access token as-is.',
      );
      // Reset credentials without the fake expiry_date so the token is used directly.
      auth.setCredentials({ access_token: token });
    }

    try {
      const classroom = google.classroom({ version: 'v1', auth });

      const coursesRes = await classroom.courses.list({
        courseStates: ['ACTIVE'],
      });
      const courses = coursesRes.data.courses || [];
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
            let courseDeadlines = 0;

            assignments.forEach((work) => {
              const submission = submissions.find(
                (s) => s.courseWorkId === work.id,
              );
              const isDone =
                submission?.state === 'TURNED_IN' ||
                submission?.state === 'RETURNED';
              if (isDone) return;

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

              upcomingTasks.push({
                title: work.title || 'Без назви',
                dueDate: dueDateString,
                isOverdue,
                isToday,
                link: work.alternateLink || '',
              });
            });

            const completedCount = submissions.filter(
              (s) => s.state === 'TURNED_IN' || s.state === 'RETURNED',
            ).length;

            return {
              id: course.id,
              name: course.name || 'Курс',
              teacherName,
              completed: completedCount,
              total: assignments.length,
              deadlines: courseDeadlines,
              tasks: upcomingTasks,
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
      };

      this.statsCache.set(token, { data: responseData, timestamp: Date.now() });
      return responseData;
    } catch (error: unknown) {
      // ESLint fixed: змінили any на unknown
      console.error('Classroom API Error:', error);
      // Безпечна перевірка типу помилки для ESLint
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code: number }).code === 401
      ) {
        throw new UnauthorizedException('Google session expired');
      }
      return { courses: 0, deadlines: 0, efficiency: 0, detailedCourses: [] };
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
      if (!user) return { error: 'User not found' };

      const connectCode = crypto.randomBytes(8).toString('hex');
      await this.usersService.updateTelegramCode(user.id, connectCode);

      return { link: `https://t.me/DilDo_ControlBot?start=${connectCode}` };
    } catch {
      // ESLint fixed: прибрали _error
      return { error: 'Failed to generate link' };
    }
  }
}
