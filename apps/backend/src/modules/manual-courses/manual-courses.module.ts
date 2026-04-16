import { Module } from '@nestjs/common';
import { ManualCoursesController } from './manual-courses.controller';
import { ManualCoursesService } from './manual-courses.service';
import { UsersModule } from '../users/users.module';
import { ProvidersModule } from '../providers/providers.module';

@Module({
  imports: [UsersModule, ProvidersModule],
  controllers: [ManualCoursesController],
  providers: [ManualCoursesService],
  exports: [ManualCoursesService],
})
export class ManualCoursesModule {}
