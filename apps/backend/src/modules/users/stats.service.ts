import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { prisma } from '../../prisma/prisma.client';
import { ProviderFactory } from '../providers/provider.factory';
import { StatsData, CourseDetail, TaskDetail, Achievement } from './types';
import { GamificationService } from './gamification.service';

@Injectable()
export class StatsService {
  private readonly logger = new Logger(StatsService.name);
  private prisma = prisma;

  constructor(
    private readonly providerFactory: ProviderFactory,
    private readonly gamificationService: GamificationService,
  ) {}

  async getStats(userId: string): Promise<StatsData> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        accounts: true,
        ignoredTasks: true,
        ignoredCourses: true,
        submissions: true,
      },
    });


    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const detailedCourses: CourseDetail[] = [];
    const hiddenCoursesList: { id: string; name: string; provider?: string }[] =
      [];
    let totalAssignments = 0;
    let totalCompleted = 0;
    let totalDeadlines = 0;
    const activityMap: Record<string, number> = {};
    const connectedAccounts: StatsData['connectedAccounts'] = [];

    for (const account of user.accounts) {
      try {
        const provider = this.providerFactory.getProvider(account.provider);

        // Налаштовуємо колбек для оновлення токенів у БД
        provider.onTokenUpdate = async (tokens) => {
          this.logger.log(
            `Refreshing tokens for user ${userId}, provider ${account.provider}`,
          );
          await this.prisma.account.update({
            where: {
              userId_provider_providerId: {
                userId,
                provider: account.provider,
                providerId: account.providerId,
              },
            },
            data: {
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
            },
          });
        };

        const courses = await provider.getCourses({
          accessToken: account.accessToken || undefined,
          refreshToken: account.refreshToken || undefined,
          instanceUrl: account.instanceUrl || undefined,
          login: account.login || undefined,
          password: account.password || undefined,
        });

        const ignoredCourseIds = user.ignoredCourses
          .filter((ic) => ic.provider === account.provider)
          .map((ic) => ic.courseId);


        const ignoredTaskIds = user.ignoredTasks
          .filter((it) => it.provider === account.provider)
          .map((it) => it.taskId);

        for (const course of courses) {
          if (ignoredCourseIds.includes(course.id)) {
            hiddenCoursesList.push({
              id: course.id,
              name: course.name,
              provider: account.provider,
            });
            continue;
          }

          const { tasks, completedTaskIds } = await provider.getTasks(
            course.id,
            {
              accessToken: account.accessToken || undefined,
              refreshToken: account.refreshToken || undefined,
              instanceUrl: account.instanceUrl || undefined,
              login: account.login || undefined,
              password: account.password || undefined,
            },
          );

          // Логування нових здач для ачівок
          for (const taskId of completedTaskIds) {
            const existingSubmission = user.submissions.find(
              (s) => s.taskId === taskId && s.provider === account.provider,
            );
            
            const taskInfo = tasks.find((t) => t.id === taskId);
            const realSubmittedAt = taskInfo?.submittedAt || new Date();

            if (!existingSubmission) {
              await this.prisma.submission.create({
                data: {
                  userId,
                  taskId,
                  provider: account.provider,
                  dueDate: taskInfo?.dueDateFull || null,
                  submittedAt: realSubmittedAt,
                },
              });
            } else if (taskInfo?.submittedAt) {
              // Якщо в базі крива дата (наприклад, просто час синхронізації), а провайдер дав точну — оновлюємо
              const dbDate = new Date(existingSubmission.submittedAt).getTime();
              const realDate = new Date(taskInfo.submittedAt).getTime();
              
              // Якщо різниця більше 1 години (щоб не смикати базу просто так)
              if (Math.abs(dbDate - realDate) > 3600000) {
                await this.prisma.submission.update({
                  where: { id: existingSubmission.id },
                  data: { submittedAt: taskInfo.submittedAt }
                });
              }
            }
          }



          const upcomingTasks: TaskDetail[] = [];
          const hiddenTasks: TaskDetail[] = [];
          let courseDeadlines = 0;
          let visibleTasksCount = 0;

          tasks.forEach((task) => {
            const isDone = completedTaskIds.includes(task.id);
            if (isDone) return;

            const isIgnored = ignoredTaskIds.includes(task.id);

            let isToday = false;
            let isOverdue = false;

            if (task.dueDateFull) {
              const d = new Date(task.dueDateFull);
              d.setHours(0, 0, 0, 0);
              isToday = d.getTime() === today.getTime();
              isOverdue = d.getTime() < today.getTime();
              if (isToday) courseDeadlines++;
            }

            const taskDetail: TaskDetail = {
              id: task.id,
              title: task.title,
              dueDate: task.dueDate,
              isOverdue,
              isToday,
              link: task.alternateLink,
              provider: account.provider,
            };

            if (isIgnored) {
              hiddenTasks.push(taskDetail);
            } else {
              upcomingTasks.push(taskDetail);
              visibleTasksCount++;
            }
          });

          // Simplified completion tracking (we need a better way to track historical submissions for all providers)
          const completedCount = completedTaskIds.length;

          detailedCourses.push({
            id: course.id,
            name: course.name,
            teacherName: course.teacherName || 'Викладач',
            completed: completedCount,
            total: visibleTasksCount + completedCount,
            progress:
              visibleTasksCount + completedCount > 0
                ? Math.round(
                    (completedCount / (visibleTasksCount + completedCount)) *
                      100,
                  )
                : 0,
            upcomingTasks,
            hiddenTasks,
            provider: account.provider,
          });

          totalAssignments += visibleTasksCount + completedCount;
          totalCompleted += completedCount;
          totalDeadlines += courseDeadlines;
        }

        const recentSubmissions = await provider.getRecentSubmissions({
          accessToken: account.accessToken || undefined,
          refreshToken: account.refreshToken || undefined,
          instanceUrl: account.instanceUrl || undefined,
        });

        recentSubmissions.forEach((sub) => {
          activityMap[sub.date] = (activityMap[sub.date] || 0) + sub.count;
        });

        // Add to accounts status
        let daysLeft: number | null = null;
        if (account.expiresAt) {
          const expires = new Date(account.expiresAt);
          const diff = expires.getTime() - Date.now();
          daysLeft = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
        }

        connectedAccounts.push({
          provider: account.provider,
          providerId: account.providerId,
          daysLeft,
          isExpired: daysLeft === 0 && !!account.expiresAt
        });

      } catch (err: any) {
        this.logger.error(
          `Error processing account ${account.provider} for user ${userId}:`,
          err.message || err,
        );
        
        // Even if it failed, we show it in the list (maybe mark as error later)
        connectedAccounts.push({
          provider: account.provider,
          providerId: account.providerId,
          daysLeft: null,
          isExpired: err.status === 401 || err.code === 401
        });
      }
    }

    const activityHistory = Object.entries(activityMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]): { date: string; count: number } => ({
        date,
        count,
      }));

    // --- Gamification Logic ---
    const xp = this.gamificationService.calculateXP(totalCompleted);
    const level = this.gamificationService.calculateLevel(xp);
    const nextLevelExperience =
      this.gamificationService.calculateNextLevelXP(level);
    const rank = this.gamificationService.getRank(level);
    const streak = this.gamificationService.calculateStreak(activityHistory);

    // Calculate achievements
    const achievements = this.gamificationService.getAchievements({
      totalCompleted,
      totalAssignments,
      level,
      streak,
      ignoredTaskIds: user.ignoredTasks.map((it) => it.taskId),
      activityHistory,
      detailedCourses,
      submissions: user.submissions,
    });



    return {
      courses: detailedCourses.length,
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
      connectedAccounts,
    };
  }
}
