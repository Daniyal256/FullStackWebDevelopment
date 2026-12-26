import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1');
  console.log(`ShopEase: ${await app.getUrl()}`);
}

bootstrap().catch(error => {
  console.error('ShopEase startup failed:', error.message);
  process.exitCode = 1;
});
