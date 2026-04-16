import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Headers,
  Param,
  UnauthorizedException,
} from '@nestjs/common';
import { ManualCoursesService } from './manual-courses.service';
import { UsersService } from '../users/users.service';

@Controller('manual-courses')
export class ManualCoursesController {
  constructor(
    private readonly manualCoursesService: ManualCoursesService,
    private readonly usersService: UsersService,
  ) {}

  private async getUserId(authHeader: string): Promise<string> {
    const appToken = authHeader?.split(' ')[1];
    if (!appToken) throw new UnauthorizedException('No token provided');

    const user = await this.usersService.findByAppToken(appToken);
    if (!user) throw new UnauthorizedException('Invalid app token');

    return user.id;
  }

  @Post()
  async createCourse(
    @Headers('authorization') auth: string,
    @Body() body: any,
  ) {
    const userId = await this.getUserId(auth);
    return this.manualCoursesService.createCourse(userId, body);
  }

  @Get()
  async getCourses(@Headers('authorization') auth: string) {
    const userId = await this.getUserId(auth);
    return this.manualCoursesService.getCourses(userId);
  }

  @Patch(':id')
  async updateCourse(
    @Headers('authorization') auth: string,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    const userId = await this.getUserId(auth);
    return this.manualCoursesService.updateCourse(userId, id, body);
  }

  @Delete(':id')
  async deleteCourse(
    @Headers('authorization') auth: string,
    @Param('id') id: string,
  ) {
    const userId = await this.getUserId(auth);
    return this.manualCoursesService.deleteCourse(userId, id);
  }

  // --- Tasks ---

  @Post(':id/tasks')
  async createTask(
    @Headers('authorization') auth: string,
    @Param('id') courseId: string,
    @Body() body: any,
  ) {
    const userId = await this.getUserId(auth);
    return this.manualCoursesService.createTask(userId, courseId, body);
  }

  @Patch('tasks/:id')
  async updateTask(
    @Headers('authorization') auth: string,
    @Param('id') taskId: string,
    @Body() body: any,
  ) {
    const userId = await this.getUserId(auth);
    return this.manualCoursesService.updateTask(userId, taskId, body);
  }

  @Delete('tasks/:id')
  async deleteTask(
    @Headers('authorization') auth: string,
    @Param('id') taskId: string,
  ) {
    const userId = await this.getUserId(auth);
    return this.manualCoursesService.deleteTask(userId, taskId);
  }
}
