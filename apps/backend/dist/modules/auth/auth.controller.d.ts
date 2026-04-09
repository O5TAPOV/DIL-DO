import { Response } from 'express';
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
interface StatsData {
    courses: number;
    deadlines: number;
    efficiency: number;
    detailedCourses: CourseDetail[];
    hiddenCourses: {
        id: string;
        name: string;
    }[];
}
export declare class AuthController {
    private readonly usersService;
    constructor(usersService: UsersService);
    private statsCache;
    private CACHE_TTL;
    googleAuth(): void;
    googleAuthRedirect(req: GoogleRequest, res: Response): Promise<void>;
    getStats(authHeader: string, force?: string): Promise<StatsData>;
    refreshToken(authHeader: string): Promise<{
        accessToken: string;
    }>;
    getTelegramLink(authHeader: string): Promise<{
        link: null;
        error?: undefined;
    } | {
        link: string;
        error?: undefined;
    } | {
        error: string;
        link?: undefined;
    }>;
    hideCourse(authHeader: string, courseId: string): Promise<{
        success: boolean;
    }>;
    unhideCourse(authHeader: string, courseId: string): Promise<{
        success: boolean;
    }>;
}
export {};
