import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';

interface GoogleRequest {
  user: {
    email: string;
    firstName?: string; // Ось воно!
    lastName?: string;
    picture?: string;
    accessToken: string;
  };
}

@Controller('auth')
export class AuthController {
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  googleAuthRedirect(@Req() req: GoogleRequest, @Res() res: Response) {
    const { user } = req;

    // Беремо ім'я з firstName, якщо нема —lastName, інакше "Друже"
    const userName = user.firstName || user.lastName || 'Друже';
    const userPicture = user.picture || '';

    // Додаємо в URL все: токен, ім'я та навіть картинку профілю
    const frontendUrl = `http://localhost:3000/dashboard?token=${user.accessToken}&name=${encodeURIComponent(userName)}&email=${user.email}&picture=${encodeURIComponent(userPicture)}`;

    return res.redirect(frontendUrl);
  }
}
