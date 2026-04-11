import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthController } from './modules/auth/auth.controller';
import { GoogleStrategy } from './modules/auth/google.strategy';
import { UsersService } from './modules/users/users.service';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsModule } from './bot/notifications/notifications.module';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 20,
    }]),
    NotificationsModule,
  ],
  controllers: [AuthController],
  providers: [
    GoogleStrategy, 
    UsersService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    }
  ],
})
export class AppModule {}
