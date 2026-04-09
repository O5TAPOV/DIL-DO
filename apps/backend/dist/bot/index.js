"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.launchBot = void 0;
const telegraf_1 = require("telegraf");
const bot_instance_1 = require("./bot-instance");
const command_1 = require("./command");
const dotenv = require("dotenv");
const prisma_client_1 = require("../prisma/prisma.client");
dotenv.config();
let bot;
const launchBot = () => {
    const token = process.env.BOT_TOKEN;
    if (!token) {
        console.error('❌ BOT_TOKEN не знайдено в змінних оточення!');
        return;
    }
    bot = new telegraf_1.Telegraf(token);
    (0, bot_instance_1.setBot)(bot);
    bot.use(async (ctx, next) => {
        const user = ctx.from;
        const userName = user?.username ||
            `${user?.first_name || ''} ${user?.last_name || ''}`.trim() ||
            'ID: ' + user?.id;
        console.log(`\n--- [${new Date().toLocaleTimeString('uk-UA')}] UPDATE FROM: ${userName} ---`);
        console.log('Тип:', ctx.updateType);
        if (ctx.updateType === 'callback_query') {
            console.log('🔘 Натиснута кнопка:', ctx.callbackQuery.data);
        }
        else if (ctx.message && 'text' in ctx.message) {
            console.log('💬 Текст повідомлення:', `"${ctx.message.text}"`);
        }
        const start = Date.now();
        await next();
        console.log(`✅ Оброблено за ${Date.now() - start}ms`);
    });
    (0, command_1.registerHandlers)(bot);
    bot.start(async (ctx) => {
        const payload = ctx.payload;
        const telegramId = ctx.from.id.toString();
        if (payload) {
            try {
                const user = await prisma_client_1.prisma.user.findFirst({
                    where: { telegramConnectCode: payload },
                });
                if (user) {
                    await prisma_client_1.prisma.user.update({
                        where: { id: user.id },
                        data: {
                            telegramId: BigInt(telegramId),
                            telegramConnectCode: null,
                        },
                    });
                    return await ctx.reply('✅ Твій Telegram успішно привʼязано до акаунта DIL-DO!', (0, command_1.mainKeyboard)());
                }
                else {
                    return await ctx.reply('❌ Посилання застаріло або недійсне.', (0, command_1.mainKeyboard)());
                }
            }
            catch (error) {
                console.error('Помилка Prisma:', error);
                return await ctx.reply('⚠️ Помилка бази даних.', (0, command_1.mainKeyboard)());
            }
        }
        await ctx.reply('Привіт! Помічник... готовий до роботи. 🚀', (0, command_1.mainKeyboard)());
    });
    bot.on('text', async (ctx) => {
        await ctx.reply('Скористайся кнопками меню: 👇', (0, command_1.mainKeyboard)());
    });
    void bot
        .launch({ dropPendingUpdates: true })
        .then(() => console.log('🤖 DIL-DO успішно запущений!'))
        .catch((err) => {
        console.error('❌ Помилка старту бота:', err);
    });
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
};
exports.launchBot = launchBot;
//# sourceMappingURL=index.js.map