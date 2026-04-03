// apps/backend/src/bot/bot-instance.ts
import { Telegraf } from 'telegraf';

let bot: Telegraf<any>;

export const setBot = (botInstance: Telegraf<any>) => {
  bot = botInstance;
};

export const getBot = () => {
  return bot;
};
