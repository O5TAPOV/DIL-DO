export declare class NotificationsService {
    private readonly logger;
    private prisma;
    private cooldowns;
    handleCron(): Promise<void>;
    private formatDeadlineEmoji;
    private truncateText;
    private escapeHTML;
    sendTasksUpdate(telegramId: string, accessToken: string, isManual?: boolean): Promise<void>;
    isSpamming(telegramId: string): boolean;
}
