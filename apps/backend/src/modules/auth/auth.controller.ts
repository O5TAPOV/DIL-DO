import {
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
  Headers,
  Query,
  Param,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  Logger,
  Body,
  Patch,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';
import { google } from 'googleapis';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { StatsService } from '../users/stats.service';
import { StatsData } from '../users/types';
import { Request } from 'express';
import { UpdateCourseMetadataDto } from './dto/update-course-metadata.dto';

// Інтерфейс реквесту від Google
interface GoogleRequest extends Request {
  user: {
    email: string;
    firstName?: string;
    lastName?: string;
    picture?: string;
    accessToken: string;
    refreshToken?: string;
  };
}

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  private statsCache = new Map<
    string,
    { data: StatsData; timestamp: number }
  >();
  private CACHE_TTL = 2 * 60 * 1000;

  constructor(
    private readonly usersService: UsersService,
    private readonly statsService: StatsService,
  ) {
    // Автоочищення кешу кожні 10 хвилин
    setInterval(
      () => {
        const now = Date.now();
        for (const [key, value] of this.statsCache.entries()) {
          if (now - value.timestamp > this.CACHE_TTL) {
            this.statsCache.delete(key);
          }
        }
      },
      10 * 60 * 1000,
    );
  }

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req: GoogleRequest, @Res() res: Response) {
    const { user } = req;

    this.logger.log(
      `googleAuthRedirect called for: ${user?.email ?? 'MISSING'}`,
    );

    // Оновлюємо або створюємо користувача
    const dbUser = await this.usersService.findOrCreateUser({
      email: user.email,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      picture: user.picture || '',
      accessToken: user.accessToken,
      refreshToken: user.refreshToken,
    });

    // Генеруємо внутрішній токен сесії додатку (appToken)
    let appToken = dbUser.appToken;
    if (!appToken) {
      appToken = await this.usersService.generateAppToken(dbUser.id);
    }

    const userName = user.firstName || user.lastName || 'Друже';
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    // Передаємо на фронт лише appToken (внутрішній токен) замість Google Access Token!
    const frontendUrl = `${baseUrl}/dashboard?token=${appToken}&name=${encodeURIComponent(userName)}`;

    return res.redirect(frontendUrl);
  }

  @Get('me')
  async verifyMe(@Headers('authorization') authHeader: string) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token provided');

    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('Invalid app token');

    return {
      success: true,
      user: {
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    };
  }

  @Get('stats')
  async getStats(
    @Headers('authorization') authHeader: string,
    @Query('force') force?: string,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token provided');

    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const cached = this.statsCache.get(user.id);
    if (
      cached &&
      Date.now() - cached.timestamp < this.CACHE_TTL &&
      force !== 'true'
    ) {
      return cached.data;
    }

    try {
      const stats = await this.statsService.getStats(user.id);
      this.statsCache.set(user.id, { data: stats, timestamp: Date.now() });
      return stats;
    } catch (error: any) {
      this.logger.error('Stats generation error:', error);
      throw new HttpException(
        error.message || 'Internal Server Error fetching stats',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // --- DEAL-DO XXL (Premium endpoints) ---

  @Get('xxl/status')
  async getXXLStatus(@Headers('authorization') authHeader: string) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token provided');

    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const isXXL = await this.usersService.hasActiveSubscription(user.id);
    return {
      success: true,
      isXXL,
      plan: user.subscriptionPlan,
      endsAt: user.subscriptionEndsAt,
    };
  }

  @Post('xxl/upgrade')
  async upgradeToXXL(
    @Headers('authorization') authHeader: string,
    @Body('days') days: number = 30, // Можна передавати к-сть днів (для тесту)
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token provided');

    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const updatedUser = await this.usersService.upgradeToXXL(user.id, days);
    
    return {
      success: true,
      isXXL: true,
      plan: updatedUser?.subscriptionPlan,
      endsAt: updatedUser?.subscriptionEndsAt,
    };
  }

  @Get('telegram-link')
  async getTelegramLink(@Headers('authorization') authHeader: string) {
    const appToken = authHeader?.split(' ')[1];

    if (!appToken) return { link: null };

    try {
      const user = await this.usersService.findByAppToken(appToken);
      if (!user) throw new UnauthorizedException('User not found');

      const connectCode = crypto.randomBytes(8).toString('hex');
      await this.usersService.updateTelegramCode(user.id, connectCode);

      return { link: `https://t.me/DilDo_ControlBot?start=${connectCode}` };
    } catch {
      return { error: 'Failed to generate link' };
    }
  }

  @Post('connect')
  async connectProvider(
    @Headers('authorization') authHeader: string,
    @Req() req: Request,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const { provider, instanceUrl, accessToken, login, password } = req.body;

    if (!provider)
      throw new HttpException('Provider is required', HttpStatus.BAD_REQUEST);

    // For Canvas, we use instanceUrl as providerId if it's unique enough or just 'default'
    const providerId = instanceUrl || login || user.email;

    await this.usersService.linkAccount(user.id, {
      provider,
      providerId,
      instanceUrl,
      accessToken,
      login,
      password,
    });

    // Clear stats cache to force refresh with new provider
    this.statsCache.delete(user.id);

    return { success: true };
  }

  @Post('disconnect')
  async disconnectProvider(
    @Headers('authorization') authHeader: string,
    @Req() req: Request,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const { provider, providerId } = req.body;

    if (!provider || !providerId) {
      throw new HttpException(
        'Provider and ProviderId are required',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.usersService.deleteAccount(user.id, provider, providerId);

    // Clear stats cache
    this.statsCache.delete(user.id);

    return { success: true };
  }

  @Post('courses/:id/hide')
  async hideCourse(
    @Headers('authorization') authHeader: string,
    @Param('id') courseId: string,
    @Req() req: Request,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const { provider } = req.body;
    await this.usersService.hideCourse(user.id, courseId, provider || 'GOOGLE');

    // Clear stats cache
    this.statsCache.delete(user.id);

    return { success: true };
  }

  @Post('courses/:id/unhide')
  async unhideCourse(
    @Headers('authorization') authHeader: string,
    @Param('id') courseId: string,
    @Req() req: Request,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const { provider } = req.body;
    await this.usersService.unhideCourse(
      user.id,
      courseId,
      provider || 'GOOGLE',
    );

    // Clear stats cache
    this.statsCache.delete(user.id);

    return { success: true };
  }

  @Post('tasks/:id/hide')
  async hideTask(
    @Headers('authorization') authHeader: string,
    @Param('id') taskId: string,
    @Req() req: Request,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const { provider } = req.body;
    await this.usersService.hideTask(user.id, taskId, provider || 'GOOGLE');

    // Clear stats cache
    this.statsCache.delete(user.id);

    return { success: true };
  }

  @Post('tasks/:id/unhide')
  async unhideTask(
    @Headers('authorization') authHeader: string,
    @Param('id') taskId: string,
    @Req() req: Request,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const { provider } = req.body;
    await this.usersService.unhideTask(user.id, taskId, provider || 'GOOGLE');

    // Clear stats cache
    this.statsCache.delete(user.id);

    return { success: true };
  }

  @Patch('courses/:id/metadata')
  async updateCourseMetadata(
    @Headers('authorization') authHeader: string,
    @Param('id') courseId: string,
    @Body() dto: UpdateCourseMetadataDto,
    @Req() req: any,
  ) {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token');
    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('User not found');

    const provider = req.body.provider || 'GOOGLE';

    await this.usersService.updateCourseMetadata(
      user.id,
      courseId,
      provider,
      dto.enrollmentCode,
    );

    // Clear stats cache
    this.statsCache.delete(user.id);

    return { success: true };
  }
}
