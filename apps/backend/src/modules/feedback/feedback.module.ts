import { Module } from '@nestjs/common';
import { FeedbackController } from './feedback.controller';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [FeedbackController],
})
export class FeedbackModule {}
