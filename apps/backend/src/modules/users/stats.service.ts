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
        manualCourses: {
          include: { tasks: true },
        },
        pollAnswers: true,
        courseMetadata: true,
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
    let automatedCompleted = 0;
    let totalDeadlines = 0;
    const activityMap: Record<string, number> = {};
    const connectedAccounts: StatsData['connectedAccounts'] = [];

    // 1. Провайдери (Автоматичні курси)
    for (const account of user.accounts) {
      try {
        const provider = this.providerFactory.getProvider(account.provider);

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
          // Update local object to prevent multiple refreshes in the same loop
          account.accessToken = tokens.accessToken ?? null;
          account.refreshToken = tokens.refreshToken ?? null;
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

          // Логування здач
          for (const taskId of completedTaskIds) {
            const existingSubmission = user.submissions.find(
              (s) => s.taskId === taskId && s.provider === account.provider,
            );
            const taskInfo = tasks.find((t) => t.id === taskId);
            const realSubmittedAt = taskInfo?.submittedAt || new Date();

            if (!existingSubmission) {
              try {
                await this.prisma.submission.create({
                  data: {
                    userId,
                    taskId,
                    provider: account.provider,
                    dueDate: taskInfo?.dueDateFull || null,
                    submittedAt: realSubmittedAt,
                  },
                });
              } catch (e) {
                // Ignore unique constraint errors or other DB hiccups here
                // to not crash the whole stats aggregation.
                this.logger.warn(
                  `Could not create submission record for task ${taskId}: ${e.message}`,
                );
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
              source: 'AUTOMATED',
            };

            if (isIgnored) {
              hiddenTasks.push(taskDetail);
            } else {
              upcomingTasks.push(taskDetail);
              visibleTasksCount++;
            }
          });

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
            source: 'AUTOMATED',
            enrollmentCode:
              (course.enrollmentCode ||
                user.courseMetadata.find(
                  (m) =>
                    m.courseId === course.id && m.provider === account.provider,
                )?.enrollmentCode) ??
              undefined,
          });

          totalAssignments += visibleTasksCount + completedCount;
          totalCompleted += completedCount;
          automatedCompleted += completedCount;
          totalDeadlines += courseDeadlines;
        }

        const recentSubmissions = await provider.getRecentSubmissions({
          accessToken: account.accessToken || undefined,
          refreshToken: account.refreshToken || undefined,
          instanceUrl: account.instanceUrl || undefined,
        });

        recentSubmissions.forEach((sub) => {
          // Ми більше не покладаємось лише на provider.getRecentSubmissions для графіка,
          // а використовуємо це лише як додаткове джерело, якщо потрібно.
        });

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
          isExpired: daysLeft === 0 && !!account.expiresAt,
        });
      } catch (err: any) {
        this.logger.error(
          `Error processing account ${account.provider}:`,
          err.message || err,
        );
        connectedAccounts.push({
          provider: account.provider,
          providerId: account.providerId,
          daysLeft: null,
          isExpired: true,
        });
      }
    }

    // Допоміжна функція для стабільного порівняння дат (YYYY-MM-DD)
    const formatDate = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const todayStr = formatDate(today);

    // Ретельно перераховуємо активність з усіх submissions в БД (включаючи MANUAL)
    const allSubmissions = await this.prisma.submission.findMany({
      where: { userId },
    });

    const manualSubmissionsToday = allSubmissions.filter((sub) => {
      const isManual = sub.provider === 'MANUAL';
      const isToday = formatDate(sub.submittedAt) === todayStr;
      return isManual && isToday;
    });

    const eligibleManualTaskIdsToday: string[] = [];
    user.manualCourses.forEach((mc) => {
      if (mc.teacherName && mc.teacherName.trim().length >= 2) {
        mc.tasks.forEach((mt) => {
          if (manualSubmissionsToday.some((ms) => ms.taskId === mt.id)) {
            eligibleManualTaskIdsToday.push(mt.id);
          }
        });
      }
    });

    // Анти-чіт: максимум 5 ручних завдань за добу дають XP
    const manualXPCount = Math.min(eligibleManualTaskIdsToday.length, 5);

    allSubmissions.forEach((sub) => {
      const date = formatDate(sub.submittedAt);
      activityMap[date] = (activityMap[date] || 0) + 1;
    });

    // 2. Ручні курси (Manual Courses)
    for (const manual of user.manualCourses) {
      // ... (existing logic for manual courses stays same)
      const upcomingTasks: TaskDetail[] = [];
      let manualCompleted = 0;
      let manualDeadlines = 0;

      manual.tasks.forEach((task) => {
        if (task.isCompleted) {
          manualCompleted++;
          return;
        }

        let isToday = false;
        let isOverdue = false;
        let dueDateDisplay: string | null = null;

        if (task.dueDate) {
          const d = new Date(task.dueDate);
          dueDateDisplay = d.toLocaleDateString('uk-UA', {
            day: '2-digit',
            month: '2-digit',
          });
          isToday = formatDate(d) === todayStr;
          isOverdue = d.getTime() < today.getTime() && !isToday;
          if (isToday) manualDeadlines++;
        }

        upcomingTasks.push({
          id: task.id,
          title: task.title,
          description: task.description,
          dueDate: dueDateDisplay,
          isOverdue,
          isToday,
          link: task.link || '#',
          source: 'MANUAL',
        });
      });

      detailedCourses.push({
        id: manual.id,
        name: manual.name,
        teacherName: manual.teacherName || 'Свій курс',
        completed: manualCompleted,
        total: upcomingTasks.length + manualCompleted,
        progress:
          upcomingTasks.length + manualCompleted > 0
            ? Math.round(
                (manualCompleted / (upcomingTasks.length + manualCompleted)) *
                  100,
              )
            : 0,
        upcomingTasks,
        hiddenTasks: [],
        source: 'MANUAL',
      });

      totalAssignments += upcomingTasks.length + manualCompleted;
      totalCompleted += manualCompleted;
      totalDeadlines += manualDeadlines;
    }

    const activityHistory = Object.entries(activityMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]): { date: string; count: number } => ({
        date,
        count,
      }));

    // 3. Гейміфікація та Ачівки
    // Використовуємо всі історичні здачі (навіть для архівованих курсів), щоб рівень і XP ніколи не падали
    const historicalAutomatedCompleted = Math.max(
      automatedCompleted,
      allSubmissions.filter((s) => s.provider !== 'MANUAL').length,
    );
    const historicalManualCompleted = allSubmissions.filter(
      (s) => s.provider === 'MANUAL',
    ).length;
    const globalTotalCompleted =
      historicalAutomatedCompleted + historicalManualCompleted;

    // Фікс циклічної залежності: спочатку рахуємо XP без ачівок, щоб дізнатися Level
    const baseUnlocks = this.gamificationService.getAchievements({
      totalCompleted: globalTotalCompleted, // глобальний прогрес
      totalAssignments: Math.max(totalAssignments, globalTotalCompleted), // щоб не було від'ємних значень
      level: 0,
      streak: 0,
      ignoredTaskIds: user.ignoredTasks.map((it) => it.taskId),
      activityHistory,
      detailedCourses,
      submissions: allSubmissions,
      unlockedAchievementIds: user.unlockedAchievementIds,
      pollVotesCount: user.pollAnswers.length,
    });

    const streak = this.gamificationService.calculateStreak(activityHistory);
    const baseXP = this.gamificationService.calculateXP(
      historicalAutomatedCompleted,
      historicalManualCompleted, // Використовуємо історичні ручні здачі, а не тільки сьогоднішні!
      baseUnlocks,
    );
    const estimatedLevel = this.gamificationService.calculateLevel(baseXP);

    // Тепер пропускаємо ачівки через справжній левел
    const finalUnlocks = this.gamificationService.getAchievements({
      totalCompleted: globalTotalCompleted,
      totalAssignments: Math.max(totalAssignments, globalTotalCompleted),
      level: estimatedLevel,
      streak,
      ignoredTaskIds: user.ignoredTasks.map((it) => it.taskId),
      activityHistory,
      detailedCourses,
      submissions: allSubmissions,
      unlockedAchievementIds: user.unlockedAchievementIds,
      pollVotesCount: user.pollAnswers.length,
    });

    const xp = this.gamificationService.calculateXP(
      historicalAutomatedCompleted,
      historicalManualCompleted,
      finalUnlocks,
    );
    const level = this.gamificationService.calculateLevel(xp);
    const rank = this.gamificationService.getRank(level);
    const nextLevelExperience =
      this.gamificationService.calculateNextLevelXP(level);

    // Персистентність ачівок
    const newUnlockedIds = finalUnlocks
      .filter((a) => a.unlocked && !user.unlockedAchievementIds.includes(a.id))
      .map((a) => a.id);

    if (newUnlockedIds.length > 0) {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          unlockedAchievementIds: {
            push: newUnlockedIds,
          },
        },
      });
      this.logger.log(
        `Unlocked ${newUnlockedIds.length} new achievements for user ${userId}`,
      );
    }

    return {
      courses: detailedCourses.length,
      deadlines: totalDeadlines,
      efficiency:
        totalAssignments > 0
          ? Math.round((totalCompleted / totalAssignments) * 100)
          : 0, // efficiency рахуємо по АКТИВНИХ курсах
      detailedCourses,
      hiddenCourses: hiddenCoursesList,
      gamification: {
        level,
        xp,
        streak,
        rank,
        nextLevelExperience,
        totalCompleted: globalTotalCompleted, // Відображаємо абсолютний максимум
      },
      activityHistory,
      achievements: finalUnlocks,
      connectedAccounts,
      submissions: allSubmissions,
    };
  }
}
