import { Injectable } from '@nestjs/common';
import { Achievement } from './types';

@Injectable()
export class GamificationService {
  private readonly RARITY_XP: Record<string, number> = {
    common: 50,
    rare: 100,
    epic: 250,
    legendary: 500,
  };

  calculateXP(
    automatedCompleted: number,
    manualCompleted: number,
    unlockedAchievements: Achievement[],
  ): number {
    const baseXP = (automatedCompleted + manualCompleted) * 50;
    const achievementXP = unlockedAchievements
      .filter((a) => a.unlocked)
      .reduce((acc, a) => acc + (a.xpReward || 0), 0);

    return baseXP + achievementXP;
  }

  calculateLevel(xp: number): number {
    return Math.floor(Math.sqrt(xp / 100)) + 1;
  }

  calculateNextLevelXP(level: number): number {
    return Math.pow(level, 2) * 100;
  }

  calculateStreak(activityHistory: { date: string; count: number }[]): number {
    if (activityHistory.length === 0) return 0;

    const submissionDays = activityHistory
      .filter((a) => a.count > 0)
      .map((a) => a.date)
      .sort()
      .reverse();

    if (submissionDays.length === 0) return 0;

    let streak = 0;
    const todayStr = new Date().toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000)
      .toISOString()
      .split('T')[0];

    if (
      submissionDays.includes(todayStr) ||
      submissionDays.includes(yesterdayStr)
    ) {
      let currentCheck = submissionDays.includes(todayStr)
        ? new Date(todayStr)
        : new Date(yesterdayStr);
      while (
        submissionDays.includes(currentCheck.toISOString().split('T')[0])
      ) {
        streak++;
        const nextDate = new Date(currentCheck);
        nextDate.setDate(nextDate.getDate() - 1);
        currentCheck = nextDate;
      }
    }
    return streak;
  }

  getRank(level: number): string {
    if (level >= 100) return 'DIL-DO GOD 🌌';

    const titles = [
      'Fresh Meat',
      'DIL-DO Recruit',
      'Deadline Dodger',
      'Nanomachine Student',
      'Academic Guerilla',
      'Task Assassin',
      'Grade Hunter',
      'Scholar of Fortune',
      'Procrastination Slayer',
      'DIL-DO Sensei',
      'Legend Architect',
      'Grandmaster of DIL-DOs',
      'Demigod of Deadlines',
      'Academic Titan',
      'Eternal Scholar',
    ];

    const titleIdx = Math.min(Math.floor((level - 1) / 7), titles.length - 1);
    const title = titles[titleIdx];
    
    const RomanNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
    const subLevel = ((level - 1) % 7);
    
    return `${title} ${RomanNumerals[subLevel]}`;
  }

  getAchievements(stats: {
    totalCompleted: number;
    totalAssignments: number;
    level: number;
    streak: number;
    ignoredTaskIds: string[];
    activityHistory: { date: string; count: number }[];
    detailedCourses: any[];
    submissions?: { submittedAt: Date; dueDate: Date | null }[];
    unlockedAchievementIds?: string[];
    pollVotesCount?: number;
  }): Achievement[] {
    const {
      totalCompleted,
      totalAssignments,
      level,
      streak,
      ignoredTaskIds,
      activityHistory,
      detailedCourses,
      submissions = [],
      unlockedAchievementIds = [],
      pollVotesCount = 0,
    } = stats;

    const efficiency =
      totalAssignments > 0
        ? Math.round((totalCompleted / totalAssignments) * 100)
        : 0;
    const totalOverdue = detailedCourses.reduce(
      (acc, c) => acc + c.upcomingTasks.filter((t: any) => t.isOverdue).length,
      0,
    );

    const achievements: (Achievement & { category?: string })[] = [
      {
        id: 'first_blood',
        title: 'FIRST BLOOD',
        category: 'PROGRESS',
        description: 'Здано найпершу роботу в житті проєкту.',
        unlocked: totalCompleted >= 1,
        icon: '🩸',
        rarity: 'common',
        reference: 'Mortal Kombat / CS 1.6',
        xpReward: this.RARITY_XP['common'],
      },
      {
        id: 'gas_gas_gas',
        title: 'GAS GAS GAS',
        category: 'SPEED',
        description:
          'Здано 3 або більше робіт за один день. Eurobeat інтенсифікується!',
        unlocked: activityHistory.some((a) => a.count >= 3),
        icon: '🏎️',
        rarity: 'rare',
        reference: 'Initial D',
        xpReward: this.RARITY_XP['rare'],
      },
      {
        id: 'nanomachines_son',
        title: 'Nanomachines, son!',
        category: 'LEVEL',
        description:
          'Досягнуто 5 рівня. Твердість освіти зростає у відповідь на фізичну травму!',
        unlocked: level >= 5,
        icon: '🦾',
        rarity: 'rare',
        reference: 'Metal Gear Rising',
        xpReward: this.RARITY_XP['rare'],
      },
      {
        id: 'bankai',
        title: 'BANKAI!',
        category: 'LEVEL',
        description:
          'Досягнуто 10 рівня. Ваша заліковка вивільнила свою справжню форму.',
        unlocked: level >= 10,
        icon: '⚔️',
        rarity: 'epic',
        reference: 'Bleach',
        xpReward: this.RARITY_XP['epic'],
      },
      {
        id: 'rules_of_nature',
        title: 'Rules of Nature!',
        category: 'SPEED',
        description:
          'Здано роботу менш ніж за 1 годину до дедлайну. AND THEY RUN WHEN THE SUN COMES UP!',
        unlocked: submissions.some((s) => {
          if (!s.dueDate) return false;
          const diff =
            new Date(s.dueDate).getTime() - new Date(s.submittedAt).getTime();
          return diff > 0 && diff < 3600000;
        }),
        icon: '⚙️',
        rarity: 'legendary',
        reference: 'Metal Gear Rising',
        xpReward: this.RARITY_XP['legendary'],
      },
      {
        id: 'yare_yare',
        title: 'Yare Yare Daze',
        category: 'SPECIAL',
        description: 'Приховано 5 завдань. Який клопіт ці дедлайни...',
        unlocked: ignoredTaskIds.length >= 5,
        icon: '🧢',
        rarity: 'common',
        reference: "JoJo's Bizarre Adventure",
        xpReward: this.RARITY_XP['common'],
      },
      {
        id: 'solid_snake',
        title: 'Solid Snake',
        category: 'STREAK',
        description: 'Утримуйте стрік здач протягом 7 днів поспіль.',
        unlocked: streak >= 7,
        icon: '🐍',
        rarity: 'legendary',
        reference: 'Metal Gear Solid',
        xpReward: this.RARITY_XP['legendary'],
      },
      {
        id: 'omae_wa_mou',
        title: 'Omae Wa Mou Shindeiru',
        category: 'SPEED',
        description: 'Здано роботу, яка була прострочена на 7+ днів. Нані?!',
        unlocked: submissions.some((s) => {
          if (!s.dueDate) return false;
          const diff =
            new Date(s.submittedAt).getTime() - new Date(s.dueDate).getTime();
          return diff > 7 * 24 * 3600000;
        }),
        icon: '✨',
        rarity: 'rare',
        reference: 'Hokuto No Ken',
        xpReward: this.RARITY_XP['rare'],
      },
      {
        id: 'nier_automata',
        title: 'Weight of the World',
        category: 'BULK',
        description:
          'Мати більше 15 активних завдань одночасно. Світ тисне на плечі.',
        unlocked: totalAssignments - totalCompleted >= 15,
        icon: '🤖',
        rarity: 'rare',
        reference: 'Nier: Automata',
        xpReward: this.RARITY_XP['rare'],
      },
      {
        id: 'to_be_continued',
        title: 'To Be Continued...',
        category: 'SPECIAL',
        description: 'Отримано першу прострочку. *Roundabout інтенсифікується*',
        unlocked: totalOverdue >= 1,
        icon: '➡️',
        rarity: 'common',
        reference: "JoJo's Bizarre Adventure",
        xpReward: this.RARITY_XP['common'],
      },
      {
        id: 'fnaf_6am',
        title: '6 AM',
        category: 'SPEED',
        description:
          'Здати завдання між 05:00 та 07:00 ранку. Ви пережили цю ніч!',
        unlocked: submissions.some((s) => {
          const hours = new Date(s.submittedAt).getHours();
          return hours >= 5 && hours < 7;
        }),
        icon: '🐻',
        rarity: 'epic',
        reference: "Five Nights at Freddy's",
        xpReward: this.RARITY_XP['epic'],
      },
      {
        id: 'minecraft_diamonds',
        title: 'DIAMONDS!',
        category: 'LEVEL',
        description: 'Досягнути 20 рівня. Нарешті знайдено щось справді цінне!',
        unlocked: level >= 20,
        icon: '💎',
        rarity: 'legendary',
        reference: 'Minecraft',
        xpReward: this.RARITY_XP['legendary'],
      },
      {
        id: 'doing_my_part',
        title: "I'm doing my part!",
        category: 'BULK',
        description:
          'Сумарно здати 50 завдань через DIL-DO. Громадянство гарантовано!',
        unlocked: totalCompleted >= 50,
        icon: '🎖️',
        rarity: 'epic',
        reference: 'Starship Troopers',
        xpReward: this.RARITY_XP['epic'],
      },
      {
        id: 'stonks',
        title: 'STONKS',
        category: 'PROGRESS',
        description: 'Досягти 100% загальної ефективності. Графіки лише вгору!',
        unlocked: efficiency === 100 && totalCompleted >= 5,
        icon: '📈',
        rarity: 'rare',
        reference: 'Stonks Meme',
        xpReward: this.RARITY_XP['rare'],
      },
      {
        id: 'you_died',
        title: 'YOU DIED',
        category: 'SPECIAL',
        description: 'Ефективність впала нижче 20%. Пора братися за розум...',
        unlocked: efficiency < 20 && totalAssignments >= 10,
        icon: '💀',
        rarity: 'common',
        reference: 'Dark Souls',
        xpReward: this.RARITY_XP['common'],
      },
      {
        id: 'voice_of_community',
        title: 'Голос Громади',
        category: 'SOCIAL',
        description: 'Участь у житті DIL-DO – проголосовано в опитуванні.',
        unlocked: pollVotesCount >= 1,
        icon: '🗳️',
        rarity: 'rare',
        reference: 'Democracy!',
        xpReward: this.RARITY_XP['rare'],
      },
    ];

    return achievements.sort((a, b) => {
      const order = ['LEVEL', 'STREAK', 'SPEED', 'BULK', 'PROGRESS', 'SOCIAL', 'SPECIAL'];
      return order.indexOf(a.category!) - order.indexOf(b.category!);
    });
  }
}
