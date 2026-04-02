import { Injectable } from '@nestjs/common';
import { google } from 'googleapis';

@Injectable()
export class ClassroomService {
  async getCourses(accessToken: string) {
    const auth = new google.auth.OAuth2();
    auth.setCredentials({ access_token: accessToken });

    const classroom = google.classroom({ version: 'v1', auth });
    // Отримуємо список курсів
    const response = await classroom.courses.list({
      courseStates: ['ACTIVE'],
    });

    return response.data.courses || [];
  }
}
