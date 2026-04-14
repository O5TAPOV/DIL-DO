import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { UsersModule } from '../../modules/users/users.module';
import { ProvidersModule } from '../../modules/providers/providers.module';

@Module({
  imports: [UsersModule, ProvidersModule],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
