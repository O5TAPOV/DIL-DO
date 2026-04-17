export interface TaskDetail {
  id: string;
  title: string;
  dueDate: string | null;
  isOverdue: boolean;
  isToday: boolean;
  link: string;
  description?: string | null;

  provider?: string;
  source?: 'AUTOMATED' | 'MANUAL';
}

export interface CourseDetail {
  id: string;
  name: string;
  teacherName: string;
  completed: number;
  total: number;
  progress: number;
  upcomingTasks: TaskDetail[];
  hiddenTasks: TaskDetail[];
  provider?: string;
  source?: 'AUTOMATED' | 'MANUAL';
  enrollmentCode?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
  reference?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  xpReward: number;
}

export interface StatsData {
  courses: number;
  deadlines: number;
  efficiency: number;
  detailedCourses: CourseDetail[];
  hiddenCourses: { id: string; name: string; provider?: string }[];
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
  connectedAccounts: {
    provider: string;
    providerId: string;
    daysLeft: number | null;
    isExpired: boolean;
  }[];
  submissions?: any[];
}
