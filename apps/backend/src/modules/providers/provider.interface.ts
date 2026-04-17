export interface ProviderTask {
  id: string;
  title: string;
  dueDate: string | null;
  dueDateFull: Date | null;
  alternateLink: string;
  isOverdue?: boolean;
  submittedAt?: Date;
}

export interface ProviderCourse {
  id: string;
  name: string;
  teacherName?: string;
  alternateLink?: string | null;
  provider?: string;
  enrollmentCode?: string;
}

export interface ProviderCredentials {
  accessToken?: string;
  refreshToken?: string;
  instanceUrl?: string;
  login?: string;
  password?: string;
}

export interface IEducationProvider {
  id: string; // e.g., 'GOOGLE', 'CANVAS', 'JETIQ'

  getCourses(credentials: ProviderCredentials): Promise<ProviderCourse[]>;

  getTasks(
    courseId: string,
    credentials: ProviderCredentials,
  ): Promise<{ tasks: ProviderTask[]; completedTaskIds: string[] }>;

  getRecentSubmissions(
    credentials: ProviderCredentials,
  ): Promise<{ date: string; count: number }[]>;

  onTokenUpdate?: (tokens: {
    accessToken?: string;
    refreshToken?: string;
  }) => Promise<void>;
}
