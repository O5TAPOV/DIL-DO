import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthController } from './modules/auth/auth.controller';
import { GoogleStrategy } from './modules/auth/google.strategy';
import { UsersService } from './modules/users/users.service';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsModule } from './bot/notifications/notifications.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    NotificationsModule,
  ],
  controllers: [AuthController],
  providers: [GoogleStrategy, UsersService],
})
export class AppModule {}
