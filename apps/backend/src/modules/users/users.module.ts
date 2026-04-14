import { Module } from '@nestjs/common';
import { UsersService } from './users.service';


import { StatsService } from './stats.service';
import { GamificationService } from './gamification.service';
import { ProvidersModule } from '../providers/providers.module';

@Module({
  imports: [ProvidersModule],
  providers: [UsersService, StatsService, GamificationService],
  exports: [UsersService, StatsService, GamificationService],
})


export class UsersModule {}
