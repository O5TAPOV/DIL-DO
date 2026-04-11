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
  Logger,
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
  rawSubmissions: any[];
  rawAssignments: any[];
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
  reference?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

interface StatsData {
  courses: number;
  deadlines: number;
  efficiency: number;
  detailedCourses: CourseDetail[];
  hiddenCourses: { id: string; name: string }[];
  gamification: {
    level: number;
    xp: number;
    streak: number;
    rank: string;
    nextLevelExperience: number;
    totalCompleted: number;
  };
  activityHistory: { date: string; count: number }[];
  achievements: Achievement[];
}

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  private statsCache = new Map<string, { data: StatsData; timestamp: number }>();
  private CACHE_TTL = 2 * 60 * 1000;

  constructor(private readonly usersService: UsersService) {
    // Автоочищення кешу кожні 10 хвилин
    setInterval(() => {
      const now = Date.now();
      for (const [key, value] of this.statsCache.entries()) {
        if (now - value.timestamp > this.CACHE_TTL) {
          this.statsCache.delete(key);
        }
      }
    }, 10 * 60 * 1000);
  }

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req: GoogleRequest, @Res() res: Response) {
    const { user } = req;

    this.logger.log(`googleAuthRedirect called for: ${user?.email ?? 'MISSING'}`);

    // Оновлюємо або створюємо користувача
    const dbUser = await this.usersService.findOrCreateUser({
      email: user.email,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      picture: user.picture || '',
      accessToken: user.accessToken,
      refreshToken: user.refreshToken,
    });

    // Генеруємо внутрішній токен сесії додатку (appToken)
    let appToken = dbUser.appToken;
    if (!appToken) {
      appToken = await this.usersService.generateAppToken(dbUser.id);
    }

    const userName = user.firstName || user.lastName || 'Друже';
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    // Передаємо на фронт лише appToken (внутрішній токен) замість Google Access Token!
    const frontendUrl = `${baseUrl}/dashboard?token=${appToken}&name=${encodeURIComponent(userName)}`;

    return res.redirect(frontendUrl);
  }

  @Get('me')
  async verifyMe(@Headers('authorization') authHeader: string) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token provided');

    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('Invalid app token');

    return { 
      success: true, 
      user: {
        name: user.name,
        email: user.email,
        picture: user.picture
      } 
    };
  }

  @Get('stats')
  async getStats(
    @Headers('authorization') authHeader: string,
    @Query('force') force?: string,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token provided');

    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const cached = this.statsCache.get(user.id);
    if (
      cached &&
      Date.now() - cached.timestamp < this.CACHE_TTL &&
      force !== 'true'
    ) {
      return cached.data;
    }

    if (!user.accessToken) {
      throw new UnauthorizedException('Google integration incomplete');
    }

    const auth = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    );

    // Встановлюємо і access, і refresh токени. 
    // Google Auth Library автоматично оновить access token при 401.
    auth.setCredentials({ 
      access_token: user.accessToken,
      refresh_token: user.refreshToken || undefined
    });

    auth.on('tokens', (tokens) => {
      if (tokens.access_token) {
        this.logger.log(`Auto-refreshed access token for user ${user.id}`);
        this.usersService.updateAccessToken(user.id, tokens.access_token).catch(e => {
          this.logger.error(`Failed to save auto-refreshed token: ${e}`);
        });
      }
    });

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
              classroom.courses.teachers.list({ courseId: course.id }).catch(() => null)
            ]);

            const assignments = workRes.data.courseWork || [];
            const submissions = subRes.data.studentSubmissions || [];
            
            const teacherName = teachersRes?.data?.teachers?.[0]?.profile?.name?.fullName || 'Викладач';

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
              rawSubmissions: submissions,
              rawAssignments: assignments,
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
      const allSubmissions: any[] = []; // Для аналітики
      const allUpcomingTasksMap: TaskDetail[] = [];

      results.forEach((res) => {
        totalAssignments += res.total;
        totalCompleted += res.completed;
        totalDeadlines += res.deadlines;
        allUpcomingTasksMap.push(...res.tasks);
        allSubmissions.push(...res.rawSubmissions.map(s => {
          // Шукаємо дедлайн для цієї роботи в rawAssignments
          const work = res.rawAssignments.find(w => w.id === s.courseWorkId);
          return { ...s, dueDate: work?.dueDate, dueTime: work?.dueTime };
        }));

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

      // --- ЛОГІКА ГЕЙМІФІКАЦІЇ ТА АНАЛІТИКИ ---
      
      // 1. XP та Рівень
      const xp = totalCompleted * 50;
      const level = Math.floor(Math.sqrt(xp / 100)) + 1;
      const nextLevelExperience = Math.pow(level, 2) * 100;
      
      const ranks = [
        "Student Intern", "Deadline Fighter", "Task Assassin", 
        "Academic Architect", "Grade Hunter", "Classroom Ranger", 
        "Optimizer Master", "University Legend", "DIL-DO LEGEND"
      ];
      const rankIdx = Math.min(Math.floor(level / 10), ranks.length - 1);
      const rank = level >= 100 ? "DIL-DO LEGEND" : ranks[rankIdx];

      // 2. Історія активності (для графіка)
      const activityMap: Record<string, number> = {};
      const completedSubmissions = allSubmissions.filter(s => s.state === 'TURNED_IN' || s.state === 'RETURNED');
      
      completedSubmissions.forEach(sub => {
        if (sub.updateTime) {
          const date = new Date(sub.updateTime).toISOString().split('T')[0];
          activityMap[date] = (activityMap[date] || 0) + 1;
        }
      });

      const activityHistory = Object.entries(activityMap)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, count]) => ({ date, count }));

      // 3. Стріки (Hard Mode: здав сьогодні + безперервність)
      const submissionDays = Object.keys(activityMap).sort().reverse();
      let streak = 0;
      const todayStr = new Date().toISOString().split('T')[0];
      const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

      if (submissionDays.includes(todayStr) || submissionDays.includes(yesterdayStr)) {
        let currentCheck = submissionDays.includes(todayStr) ? new Date(todayStr) : new Date(yesterdayStr);
        while (submissionDays.includes(currentCheck.toISOString().split('T')[0])) {
          streak++;
          currentCheck.setDate(currentCheck.getDate() - 1);
        }
      }

      // 4. Ачівки (Achievements) — Колекція пасхалок
      const achievements: Achievement[] = [
        {
          id: 'first_blood',
          title: 'FIRST BLOOD',
          description: 'Здано найпершу роботу в житті проєкту.',
          unlocked: totalCompleted >= 1,
          icon: '🩸',
          rarity: 'common',
          reference: 'Mortal Kombat / CS 1.6'
        },
        {
          id: 'gas_gas_gas',
          title: 'GAS GAS GAS',
          description: 'Здано 3 або більше робіт за один день. Eurobeat інтенсифікується!',
          unlocked: activityHistory.some(a => a.count >= 3),
          icon: '🏎️',
          rarity: 'rare',
          reference: 'Initial D'
        },
        {
          id: 'nanomachines_son',
          title: 'Nanomachines, son!',
          description: 'Досягнуто 5 рівня. Твердість освіти зростає у відповідь на фізичну травму!',
          unlocked: level >= 5,
          icon: '🦾',
          rarity: 'rare',
          reference: 'Metal Gear Rising'
        },
        {
          id: 'bankai',
          title: 'BANKAI!',
          description: 'Досягнуто 10 рівня. Ваша заліковка вивільнила свою справжню форму.',
          unlocked: level >= 10,
          icon: '⚔️',
          rarity: 'epic',
          reference: 'Bleach'
        },
        {
          id: 'rules_of_nature',
          title: 'RULES OF NATURE!',
          description: 'Здано роботу менш ніж за 1 годину до дедлайну. AND THEY RUN WHEN THE SUN COMES UP!',
          unlocked: completedSubmissions.some(sub => {
            if (!sub.updateTime || !sub.dueDate?.day) return false;
            const subDate = new Date(sub.updateTime);
            const dueDate = new Date(sub.dueDate.year, sub.dueDate.month - 1, sub.dueDate.day, sub.dueTime?.hours || 23, sub.dueTime?.minutes || 59);
            const diffMs = dueDate.getTime() - subDate.getTime();
            return diffMs > 0 && diffMs < 3600000; // Менше 1 години до дедлайну
          }),
          icon: '🐆',
          rarity: 'epic',
          reference: 'Metal Gear Rising'
        },
        {
          id: 'omae_wa',
          title: 'Omae Wa Mou Shindeiru',
          description: 'Здано роботу, яка була прострочена на 7+ днів. Нані?!',
          unlocked: completedSubmissions.some(sub => {
            if (!sub.updateTime || !sub.dueDate?.day) return false;
            const subDate = new Date(sub.updateTime);
            const dueDate = new Date(sub.dueDate.year, sub.dueDate.month - 1, sub.dueDate.day, sub.dueTime?.hours || 23, sub.dueTime?.minutes || 59);
            const diffMs = subDate.getTime() - dueDate.getTime();
            return diffMs > (7 * 24 * 3600000); // Більше 7 днів після дедлайну
          }),
          icon: '🗯️',
          rarity: 'rare',
          reference: 'Hokuto no Ken'
        },
        {
          id: 'yare_yare',
          title: 'Yare Yare Daze',
          description: 'Приховано 5 завдань. Який клопіт ці дедлайни...',
          unlocked: ignoredTaskIds.length >= 5,
          icon: '🧢',
          rarity: 'common',
          reference: 'JoJo\'s Bizarre Adventure'
        },
        {
          id: 'solid_snake',
          title: 'Solid Snake',
          description: 'Утримуйте стрік здач протягом 7 днів поспіль.',
          unlocked: streak >= 7,
          icon: '🐍',
          rarity: 'legendary',
          reference: 'Metal Gear Solid'
        },
        {
          id: 'nier_automata',
          title: 'Weight of the World',
          description: 'Мати більше 15 активних завдань одночасно. Світ тисне на плечі.',
          unlocked: totalAssignments >= 15,
          icon: '🤖',
          rarity: 'rare',
          reference: 'Nier: Automata'
        },
        {
          id: 'to_be_continued',
          title: 'To Be Continued...',
          description: 'Отримано першу прострочку. *Roundabout інтенсифікується*',
          unlocked: detailedCourses.some(c => c.upcomingTasks.some(t => t.isOverdue)),
          icon: '➡️',
          rarity: 'common',
          reference: 'JoJo\'s Bizarre Adventure'
        }
      ];

      const responseData: StatsData = {
        courses: courses.length,
        deadlines: totalDeadlines,
        efficiency:
          totalAssignments > 0
            ? Math.round((totalCompleted / totalAssignments) * 100)
            : 0,
        detailedCourses,
        hiddenCourses: hiddenCoursesList,
        gamification: {
          level,
          xp,
          streak,
          rank,
          nextLevelExperience,
          totalCompleted,
        },
        activityHistory,
        achievements,
      };

      this.statsCache.set(user.id, { data: responseData, timestamp: Date.now() });
      return responseData;
    } catch (error: unknown) {
      this.logger.error('Classroom API Error:', error);
      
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

  @Get('telegram-link')
  async getTelegramLink(@Headers('authorization') authHeader: string) {
    const appToken = authHeader?.split(' ')[1];
    
    if (!appToken) return { link: null };

    try {
      const user = await this.usersService.findByAppToken(appToken);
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
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    await this.usersService.hideCourse(user.id, courseId);
    return { success: true };
  }

  @Post('courses/:id/unhide')
  async unhideCourse(@Headers('authorization') authHeader: string, @Param('id') courseId: string) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    await this.usersService.unhideCourse(user.id, courseId);
    return { success: true };
  }

  @Post('tasks/:id/hide')
  async hideTask(@Headers('authorization') authHeader: string, @Param('id') taskId: string) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    await this.usersService.hideTask(user.id, taskId);
    return { success: true };
  }

  @Post('tasks/:id/unhide')
  async unhideTask(@Headers('authorization') authHeader: string, @Param('id') taskId: string) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    await this.usersService.unhideTask(user.id, taskId);
    return { success: true };
  }
}
