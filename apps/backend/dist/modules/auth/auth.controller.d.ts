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
        error: string;
        accessToken?: undefined;
    } | {
        accessToken: string;
        error?: undefined;
    }>;
    getTelegramLink(authHeader: string): Promise<{
        link: null;
        error?: undefined;
    } | {
        error: string;
        link?: undefined;
    } | {
        link: string;
        error?: undefined;
    }>;
}
export {};
