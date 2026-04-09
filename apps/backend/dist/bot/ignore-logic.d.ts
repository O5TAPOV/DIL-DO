import { Context } from 'telegraf';
export declare const showCoursesList: (ctx: Context, page?: number) => Promise<true | undefined>;
export declare const showCourseTasks: (ctx: Context, courseId: string, page?: number) => Promise<void>;
export declare const handleHideTask: (ctx: Context, taskId: string, courseId: string, page: number) => Promise<void>;
