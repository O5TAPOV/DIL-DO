import { Controller, Get, UseGuards } from '@nestjs/common';
import { prisma } from '../../prisma/prisma.client';

@Controller('admin')
export class AdminController {
  constructor() {
    console.log('✅ AdminController initialized');
  }

  @Get('stats')
  async getGlobalStats() {
    console.log('[Admin] Fetching global stats...');
    try {
      const [userCount, accountCount, manualCourseCount, submissionCount] =
        await Promise.all([
          prisma.user.count(),
          prisma.account.count(),
          prisma.manualCourse.count(),
          prisma.submission.count(),
        ]);

      console.log(
        `[Admin] Stats found: ${userCount} users, ${accountCount} connections`,
      );

      const recentActivity = await prisma.submission.findMany({
        take: 20,
        orderBy: { submittedAt: 'desc' },
        include: {
          user: { select: { name: true } },
        },
      });

      return {
        users: userCount,
        connections: accountCount,
        courses: manualCourseCount,
        totalSubmissions: submissionCount,
        recentActivity: recentActivity.map((s) => ({
          user: s.user.name,
          date: s.submittedAt,
          provider: s.provider,
        })),
      };
    } catch (err) {
      console.error('[Admin] Error fetching stats:', err);
      throw err;
    }
  }
}
