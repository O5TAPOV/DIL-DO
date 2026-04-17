import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '../../prisma/prisma.client';

@Injectable()
export class ManualCoursesService {
  private prisma = prisma;

  async createCourse(
    userId: string,
    data: { name: string; teacherName?: string; color?: string },
  ) {
    return this.prisma.manualCourse.create({
      data: {
        userId,
        name: data.name,
        teacherName: data.teacherName,
        color: data.color || 'purple',
      },
    });
  }

  async getCourses(userId: string) {
    return this.prisma.manualCourse.findMany({
      where: { userId },
      include: { tasks: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateCourse(
    userId: string,
    courseId: string,
    data: { name?: string; teacherName?: string; color?: string },
  ) {
    const course = await this.prisma.manualCourse.findFirst({
      where: { id: courseId, userId },
    });

    if (!course) throw new NotFoundException('Course not found');

    return this.prisma.manualCourse.update({
      where: { id: courseId },
      data,
    });
  }

  async deleteCourse(userId: string, courseId: string) {
    const course = await this.prisma.manualCourse.findFirst({
      where: { id: courseId, userId },
    });

    if (!course) throw new NotFoundException('Course not found');

    //prisma will handle cascade if configured, but let's be safe or rely on schema
    return this.prisma.manualCourse.delete({
      where: { id: courseId },
    });
  }

  // --- Tasks ---

  async createTask(
    userId: string,
    courseId: string,
    data: {
      title: string;
      description?: string;
      dueDate?: Date;
      link?: string;
    },
  ) {
    const course = await this.prisma.manualCourse.findFirst({
      where: { id: courseId, userId },
    });

    if (!course) throw new NotFoundException('Course not found');

    return this.prisma.manualTask.create({
      data: {
        courseId,
        title: data.title,
        description: data.description,
        dueDate: data.dueDate,
        link: data.link,
      },
    });
  }

  async updateTask(
    userId: string,
    taskId: string,
    data: {
      title?: string;
      description?: string;
      dueDate?: Date;
      link?: string;
      isCompleted?: boolean;
    },
  ) {
    const task = await this.prisma.manualTask.findFirst({
      where: {
        id: taskId,
        course: { userId },
      },
    });

    if (!task) throw new NotFoundException('Task not found');

    // Якщо задача позначається як виконана і раніше вона не була такою
    if (data.isCompleted === true && !task.isCompleted) {
      try {
        await this.prisma.submission.create({
          data: {
            userId,
            taskId: task.id,
            provider: 'MANUAL',
            submittedAt: new Date(),
          },
        });
      } catch (err) {
        // Ігноруємо якщо вже є
      }
    } else if (data.isCompleted === false && task.isCompleted) {
      // Якщо знімаємо позначку - видаляємо сабмішн для графіка
      try {
        await this.prisma.submission.delete({
          where: {
            userId_taskId_provider: {
              userId,
              taskId: task.id,
              provider: 'MANUAL',
            },
          },
        });
      } catch (err) {
        // Ігноруємо якщо вже видалено
      }
    }

    return this.prisma.manualTask.update({
      where: { id: taskId },
      data,
    });
  }

  async deleteTask(userId: string, taskId: string) {
    const task = await this.prisma.manualTask.findFirst({
      where: {
        id: taskId,
        course: { userId },
      },
    });

    if (!task) throw new NotFoundException('Task not found');

    return this.prisma.manualTask.delete({
      where: { id: taskId },
    });
  }
}
