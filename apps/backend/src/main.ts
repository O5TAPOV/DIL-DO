import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { launchBot } from './bot';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Дозволяємо запити і з локалки (для тестів), і з твого нового домену Railway
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'https://dil-do-production.up.railway.app',
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Railway сам підставить порт у process.env.PORT
  const port = process.env.PORT || 3001;

  // '0.0.0.0' — це обов'язково, щоб Railway бачив твій додаток
  await app.listen(port, '0.0.0.0');

  console.log(`🚀 Application is running on port: ${port}`);

  launchBot();
}
void bootstrap();
