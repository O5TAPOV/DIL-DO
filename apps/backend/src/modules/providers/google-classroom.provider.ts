import { google, classroom_v1 } from 'googleapis';
import {
  IEducationProvider,
  ProviderCourse,
  ProviderTask,
  ProviderCredentials,
} from './provider.interface';

export class GoogleClassroomProvider implements IEducationProvider {
  id = 'GOOGLE';
  onTokenUpdate?: (tokens: {
    accessToken?: string;
    refreshToken?: string;
  }) => Promise<void>;

  async getCourses(credentials: {
    accessToken?: string;
    refreshToken?: string;
  }): Promise<ProviderCourse[]> {
    return this.executeWithRetry(credentials, async (auth) => {
      const classroom = google.classroom({ version: 'v1', auth });
      const response = await classroom.courses.list({
        courseStates: ['ACTIVE'],
        studentId: 'me',
      });

      const courses = response.data.courses || [];

      const coursesWithTeachers = await Promise.all(
        courses.map(async (c) => {
          let teacherName: string | undefined;
          try {
            // Використовуємо .list() замість .get(), бо для студентів .get() часто дає 403
            const teachersRes = await classroom.courses.teachers.list({
              courseId: c.id!,
            });
            const teachers = teachersRes.data.teachers || [];
            
            // Беремо першого-ліпшого вчителя, якщо є (зазвичай це і є owner)
            if (teachers.length > 0 && teachers[0].profile?.name?.fullName) {
              teacherName = teachers[0].profile.name.fullName;
            }
          } catch (e) {
            // Silently fail teacher fetch for students (it returns 403 even on list sometimes)
          }

          return {
            id: c.id!,
            name: c.name || 'Без назви',
            teacherName,
            alternateLink: c.alternateLink || undefined,
            enrollmentCode: c.enrollmentCode || undefined,
          };
        }),
      );

      return coursesWithTeachers;
    });
  }

  async getTasks(
    courseId: string,
    credentials: ProviderCredentials,
  ): Promise<{ tasks: ProviderTask[]; completedTaskIds: string[] }> {
    return this.executeWithRetry(credentials, async (auth) => {
      const classroom = google.classroom({ version: 'v1', auth });

      const [workRes, subRes] = await Promise.all([
        classroom.courses.courseWork.list({ courseId }),
        classroom.courses.courseWork.studentSubmissions.list({
          courseId,
          courseWorkId: '-',
          userId: 'me',
        }),
      ]);

      const assignments = workRes.data.courseWork || [];
      const submissions = subRes.data.studentSubmissions || [];

      const completedSubmissions = submissions
        .filter((s) => s.state === 'TURNED_IN' || s.state === 'RETURNED')
        .map((s) => ({
          taskId: s.courseWorkId!,
          submittedAt: s.updateTime ? new Date(s.updateTime) : undefined,
        }));

      const completedTaskIds = completedSubmissions.map((s) => s.taskId);

      const tasks: ProviderTask[] = assignments.map((a) => {
        let dueDateFull: Date | null = null;
        let dueDateStr: string | null = null;

        if (a.dueDate?.year) {
          dueDateFull = new Date(
            a.dueDate.year,
            a.dueDate.month! - 1,
            a.dueDate.day!,
            a.dueTime?.hours || 23,
            a.dueTime?.minutes || 59,
          );
          dueDateStr = `${a.dueDate.day}.${a.dueDate.month}`;
        }

        const submissionDate = completedSubmissions.find(
          (s) => s.taskId === a.id,
        )?.submittedAt;

        return {
          id: a.id!,
          title: a.title || 'Без назви',
          dueDate: dueDateStr,
          dueDateFull,
          alternateLink: a.alternateLink || '',
          submittedAt: submissionDate,
        };
      });

      return { tasks, completedTaskIds };
    });
  }

  async getRecentSubmissions(
    credentials: ProviderCredentials,
  ): Promise<{ date: string; count: number }[]> {
    return this.executeWithRetry(credentials, async (auth) => {
      const classroom = google.classroom({ version: 'v1', auth });
      const coursesRes = await classroom.courses.list({
        courseStates: ['ACTIVE'],
        studentId: 'me',
      });
      const courses = coursesRes.data.courses || [];

      const activityMap: Record<string, number> = {};
      const thirtyTwoDaysAgo = new Date();
      thirtyTwoDaysAgo.setDate(thirtyTwoDaysAgo.getDate() - 32);

      await Promise.all(
        courses.map(async (course) => {
          const subRes =
            await classroom.courses.courseWork.studentSubmissions.list({
              courseId: course.id!,
              courseWorkId: '-',
              userId: 'me',
            });

          const submissions = subRes.data.studentSubmissions || [];
          submissions.forEach((s) => {
            if (
              (s.state === 'TURNED_IN' || s.state === 'RETURNED') &&
              s.updateTime
            ) {
              const date = new Date(s.updateTime);
              if (date >= thirtyTwoDaysAgo) {
                const dateStr = date.toISOString().split('T')[0];
                activityMap[dateStr] = (activityMap[dateStr] || 0) + 1;
              }
            }
          });
        }),
      );

      return Object.entries(activityMap)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, count]) => ({ date, count }));
    });
  }

  private getAuth(credentials: ProviderCredentials) {
    const auth = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    );
    auth.setCredentials({
      access_token: credentials.accessToken,
      refresh_token: credentials.refreshToken,
    });

    auth.on('tokens', (tokens) => {
      if (this.onTokenUpdate) {
        this.onTokenUpdate({
          accessToken: tokens.access_token || undefined,
          refreshToken: tokens.refresh_token || undefined,
        }).catch((err) => console.error('Error in onTokenUpdate:', err));
      }
    });

    return auth;
  }

  private async executeWithRetry<T>(
    credentials: { accessToken?: string; refreshToken?: string },
    fn: (auth: any) => Promise<T>,
    isRetry = false,
  ): Promise<T> {
    const auth = this.getAuth(credentials);
    try {
      return await fn(auth);
    } catch (error: any) {
      // 401 Unauthorized - try to refresh token once
      if (!isRetry && error.code === 401 && credentials.refreshToken) {
        try {
          console.log(
            `[Google] 401 detected, attempting manual token refresh...`,
          );
          const { credentials: newTokens } = await auth.refreshAccessToken();

          // Notify caller about new tokens (StatsService will save them)
          if (this.onTokenUpdate) {
            await this.onTokenUpdate({
              accessToken: newTokens.access_token || undefined,
              refreshToken: newTokens.refresh_token || undefined,
            });
          }

          // Retry the function with new credentials
          return await this.executeWithRetry(
            {
              accessToken: newTokens.access_token || undefined,
              refreshToken: newTokens.refresh_token || undefined,
            },
            fn,
            true,
          );
        } catch (refreshError) {
          console.error('[Google] Manual refresh failed:', refreshError);
          throw error; // throw original 401 if refresh failed
        }
      }
      throw error;
    }
  }
}
