import axios from 'axios';
import {
  IEducationProvider,
  ProviderCourse,
  ProviderTask,
  ProviderCredentials,
} from './provider.interface';

interface CanvasCourse {
  id: number;
  name?: string;
  teachers?: { display_name: string }[];
}

interface CanvasAssignment {
  id: number;
  name?: string;
  due_at?: string;
  html_url?: string;
}

interface CanvasSubmission {
  assignment_id: number;
  workflow_state: string;
  submitted_at?: string;
}

interface CanvasQuiz {
  id: number;
  title?: string;
  due_at?: string;
  html_url?: string;
}

export class CanvasProvider implements IEducationProvider {
  id = 'CANVAS';

  async getCourses(
    credentials: ProviderCredentials,
  ): Promise<ProviderCourse[]> {
    const { instanceUrl, accessToken } = credentials;
    const baseUrl = instanceUrl || 'https://canvas.instructure.com';
    try {
      const response = await axios.get<CanvasCourse[]>(
        `${baseUrl}/api/v1/courses?enrollment_state=active&include[]=teachers`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );

      // Canvas sometimes returns courses that are not really "courses" (e.g. groups), filter them
      return response.data
        .filter((c) => c.id && c.name)
        .map((c) => ({
          id: String(c.id),
          name: c.name || 'Без назви',
          teacherName: c.teachers?.[0]?.display_name,
          alternateLink: `${baseUrl}/courses/${c.id}`,
        }));
    } catch (error) {
      console.error(`Canvas getCourses error for ${baseUrl}:`, error);
      return [];
    }
  }

  async getTasks(
    courseId: string,
    credentials: ProviderCredentials,
  ): Promise<{ tasks: ProviderTask[]; completedTaskIds: string[] }> {
    const { instanceUrl, accessToken } = credentials;
    const baseUrl = instanceUrl || 'https://canvas.instructure.com';

    try {
      const [assignmentsRes, submissionsRes, quizzesRes] = await Promise.all([
        axios.get<CanvasAssignment[]>(
          `${baseUrl}/api/v1/courses/${courseId}/assignments`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        ),
        axios.get<CanvasSubmission[]>(
          `${baseUrl}/api/v1/courses/${courseId}/students/submissions?student_ids[]=self`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        ),
        axios.get<CanvasQuiz[]>(
          `${baseUrl}/api/v1/courses/${courseId}/quizzes`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        ),
      ]);

      const submissions = submissionsRes.data || [];
      const completedTaskIds = submissions
        .filter(
          (s) =>
            s.workflow_state === 'graded' || s.workflow_state === 'submitted',
        )
        .map((s) => String(s.assignment_id));

      // Fetch specifically quiz submissions to avoid duplicates or missing completions
      let quizSubmissions: any[] = [];

      try {
        const quizSubmissionsRes = await axios.get<{ submissions: any[] }>(
          `${baseUrl}/api/v1/courses/${courseId}/quizzes/-/submissions?student_ids[]=self`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        );
        quizSubmissions = quizSubmissionsRes.data?.submissions || [];
      } catch (e) {
        console.warn(
          `Canvas quiz submissions fetch failed for course ${courseId}:`,
          e.message,
        );
      }

      quizSubmissions.forEach((s: any) => {
        // Квіз вважається зданим, якщо він має оцінку (score !== null) або статус graded/complete
        if (
          s.workflow_state === 'complete' ||
          s.workflow_state === 'graded' ||
          s.score !== null
        ) {
          completedTaskIds.push(`quiz-${s.quiz_id}`);
        }
      });

      const tasks: ProviderTask[] = (assignmentsRes.data || []).map((a) => {
        let dueDateFull: Date | null = null;
        let dueDateStr: string | null = null;

        if (a.due_at) {
          dueDateFull = new Date(a.due_at);
          dueDateStr = `${dueDateFull.getDate()}.${dueDateFull.getMonth() + 1}`;
        }

        return {
          id: String(a.id),
          title: a.name || 'Untitled Task',
          dueDate: dueDateStr,
          dueDateFull,
          alternateLink: a.html_url || '',
        };
      });

      // Add Quizzes
      const quizTasks: ProviderTask[] = (quizzesRes.data || []).map((q) => {
        let dueDateFull: Date | null = null;
        let dueDateStr: string | null = null;

        if (q.due_at) {
          dueDateFull = new Date(q.due_at);
          dueDateStr = `${dueDateFull.getDate()}.${dueDateFull.getMonth() + 1}`;
        }

        return {
          id: `quiz-${q.id}`,
          title: `[ТЕСТ] ${q.title || 'Untitled Quiz'}`,
          dueDate: dueDateStr,
          dueDateFull,
          alternateLink: q.html_url || '',
        };
      });

      return { tasks: [...tasks, ...quizTasks], completedTaskIds };
    } catch (error) {
      console.error(`Canvas getTasks error for course ${courseId}:`, error);
      return { tasks: [], completedTaskIds: [] };
    }
  }

  async getRecentSubmissions(
    credentials: ProviderCredentials,
  ): Promise<{ date: string; count: number }[]> {
    const { instanceUrl, accessToken } = credentials;
    const baseUrl = instanceUrl || 'https://canvas.instructure.com';
    try {
      const response = await axios.get<CanvasSubmission[]>(
        `${baseUrl}/api/v1/users/self/submissions?workflow_state=graded,submitted`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );

      const activityMap: Record<string, number> = {};
      response.data.forEach((s) => {
        if (s.submitted_at) {
          const date = new Date(s.submitted_at).toISOString().split('T')[0];
          activityMap[date] = (activityMap[date] || 0) + 1;
        }
      });

      return Object.entries(activityMap)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, count]) => ({ date, count }));
    } catch (error) {
      console.error(`Canvas getRecentSubmissions error:`, error);
      return [];
    }
  }
}
