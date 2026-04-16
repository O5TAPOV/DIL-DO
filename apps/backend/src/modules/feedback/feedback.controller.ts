import {
  Controller,
  Post,
  Body,
  Headers,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { prisma } from '../../prisma/prisma.client';
import { getBot } from '../../bot/bot-instance';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 3600000 } }) // 5 запитів на годину
  @Post()
  async sendFeedback(
    @Headers('authorization') authHeader: string,
    @Body('text') text: string,
  ) {
    if (!text || text.trim().length < 5) {
      throw new HttpException(
        'Напишіть трохи більше деталей про платформу',
        HttpStatus.BAD_REQUEST,
      );
    }

    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('Необхідна авторизація');

    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('Користувач не знайдений');

    // Зберігаємо в базу
    await prisma.feedback.create({
      data: {
        userId: user.id,
        text,
      },
    });

    // Сповіщення в Telegram
    const bot = getBot();
    const feedbackChatId = process.env.FEEDBACK_CHAT_ID;

    if (bot && feedbackChatId) {
      const info =
        `💡 **Нова пропозиція з сайту!**\n\n` +
        `👤 Від: ${user.name || 'Користувач'} (${user.email || '-'}) \n` +
        `📝 Текст: ${text}`;

      await bot.telegram
        .sendMessage(feedbackChatId, info, { parse_mode: 'Markdown' })
        .catch((err) => {
          console.error('Failed to send telegram notification:', err);
        });
    }

    return { success: true };
  }
}
