import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { launchBot } from './bot';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Увімкнення CORS
  app.enableCors({
    origin: 'http://localhost:3000', // Твій фронтенд
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  await app.listen(3001);
  console.log(`Application is running on: http://localhost:3001`);

  launchBot();
}
void bootstrap();
