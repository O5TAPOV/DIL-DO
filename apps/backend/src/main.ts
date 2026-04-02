import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // ... інший твій код (cors, filters тощо)
  await app.listen(3001); // Ось тут ставимо 3001
  console.log(`Application is running on: ${await app.getUrl()}`);
}
void bootstrap();
