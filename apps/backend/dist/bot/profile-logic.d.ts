import { Context } from 'telegraf';
export declare const showProfile: (ctx: Context) => Promise<import("@telegraf/types").Message.TextMessage | undefined>;
export declare const handleTimeShift: (ctx: Context, shiftMinutes: number) => Promise<import("@telegraf/types").Message.TextMessage | undefined>;
export declare const clearIgnoreList: (ctx: Context) => Promise<import("@telegraf/types").Message.TextMessage | undefined>;
