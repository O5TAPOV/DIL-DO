"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBot = exports.setBot = void 0;
let bot;
const setBot = (botInstance) => {
    bot = botInstance;
};
exports.setBot = setBot;
const getBot = () => {
    return bot;
};
exports.getBot = getBot;
//# sourceMappingURL=bot-instance.js.map