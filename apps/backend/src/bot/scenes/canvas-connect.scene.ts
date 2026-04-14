import { Scenes, Markup } from 'telegraf';
import { prisma } from '../../prisma/prisma.client';
import { mainKeyboard } from '../command';

export const CANVAS_CONNECT_SCENE = 'CANVAS_CONNECT_SCENE';

interface CanvasSession extends Scenes.SceneSessionData {
  domain?: string;
}

export const canvasConnectScene = new Scenes.WizardScene<any>(
  CANVAS_CONNECT_SCENE,
  async (ctx) => {
    await ctx.reply(
      '🎨 **Підключення Canvas**\n\n' +
        'Крок 1: Введіть домен вашого Canvas (наприклад, `canvas.instructure.com` або `canvas.tue.nl`).\n\n' +
        'Якщо ви не впевнені, просто натисніть кнопку нижче для стандартного домену.',
      Markup.keyboard([['canvas.instructure.com'], ['Скасувати ❌']]).resize(),
    );
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (ctx.message?.text === 'Скасувати ❌') {
      await ctx.reply('Дія скасована.', mainKeyboard());
      return ctx.scene.leave();
    }

    const domain = ctx.message?.text || 'canvas.instructure.com';
    ctx.wizard.state.domain = domain
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');

    await ctx.reply(
      `🌐 Домен встановлено: **${ctx.wizard.state.domain}**\n\n` +
        `Крок 2: Введіть ваш **API Token**.\n\n` +
        `Отримати його можна у вашому профілі Canvas:\n` +
        `Settings -> Approved Integrations -> + New Access Token.\n\n` +
        `Скопіюйте та надішліть його сюди:`,
      Markup.keyboard([['Скасувати ❌']]).resize(),
    );
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (ctx.message?.text === 'Скасувати ❌') {
      await ctx.reply('Дія скасована.', mainKeyboard());
      return ctx.scene.leave();
    }

    const token = ctx.message?.text;
    if (!token || token.length < 10) {
      return ctx.reply(
        '⚠️ Схоже на неправильний токен. Спробуйте ще раз або скасуйте дію.',
      );
    }

    const domain = ctx.wizard.state.domain;
    const telegramId = ctx.from.id.toString();

    try {
      const user = await prisma.user.findFirst({
        where: { telegramId: BigInt(telegramId) },
      });

      if (!user) throw new Error('Користувача не знайдено');

      await prisma.account.upsert({
        where: {
          userId_provider_providerId: {
            userId: user.id,
            provider: 'CANVAS',
            providerId: domain, // Use domain as providerId for now
          },
        },
        update: {
          accessToken: token,
          instanceUrl: `https://${domain}`,
        },
        create: {
          userId: user.id,
          provider: 'CANVAS',
          providerId: domain,
          accessToken: token,
          instanceUrl: `https://${domain}`,
        },
      });

      await ctx.reply(
        '✅ **Canvas успішно підключено!**\n\n' +
          'Тепер я буду підтягувати завдання і з вашої системи Canvas. Спробуйте оновити хвости! 🔄',
        mainKeyboard(),
      );
    } catch (error) {
      console.error('Canvas connection error:', error);
      await ctx.reply(
        '❌ Сталася помилка при збереженні даних. Спробуйте пізніше.',
      );
    }

    return ctx.scene.leave();
  },
);
