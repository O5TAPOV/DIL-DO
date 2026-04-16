import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthController } from './modules/auth/auth.controller';
import { GoogleStrategy } from './modules/auth/google.strategy';
import { UsersService } from './modules/users/users.service';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsModule } from './bot/notifications/notifications.module';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ProvidersModule } from './modules/providers/providers.module';
import { UsersModule } from './modules/users/users.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { ManualCoursesModule } from './modules/manual-courses/manual-courses.module';
import { BroadcastsModule } from './modules/broadcasts/broadcasts.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 20,
      },
    ]),
    NotificationsModule,
    ProvidersModule,
    UsersModule,
    FeedbackModule,
    ManualCoursesModule,
    BroadcastsModule,
    AdminModule,
  ],

  controllers: [AuthController],
  providers: [
    GoogleStrategy,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
