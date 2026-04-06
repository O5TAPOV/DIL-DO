"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.launchBot = void 0;
const telegraf_1 = require("telegraf");
const bot_instance_1 = require("./bot-instance");
const command_1 = require("./command");
const dotenv = require("dotenv");
dotenv.config();
let bot;
const launchBot = () => {
    const token = process.env.BOT_TOKEN;
    if (!token)
        return;
    bot = new telegraf_1.Telegraf(token);
    (0, bot_instance_1.setBot)(bot);
    bot.use((ctx, next) => {
        console.log('--- НОВИЙ АПДЕЙТ ---');
        console.log('Тип:', ctx.updateType);
        if (ctx.message && 'text' in ctx.message) {
            console.log('Текст повідомлення:', `"${ctx.message.text}"`);
        }
        return next();
    });
    (0, command_1.registerHandlers)(bot);
    bot.start(async (ctx) => {
        await ctx.reply('Привіт! Помічник Daily Integrated Learning & Data Optimizer (DIL-DO) готовий до роботи. Тисни кнопку в меню.');
    });
    void bot
        .launch({ dropPendingUpdates: true })
        .then(() => console.log('🤖 DIL-DO успішно запущений!'))
        .catch((err) => console.error('Помилка старту:', err));
};
exports.launchBot = launchBot;
//# sourceMappingURL=index.js.map