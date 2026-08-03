import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JobModule } from './job.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(JobModule, {
    logger: ['log', 'error', 'warn'],
  });

  app.enableShutdownHooks();

  const logger = new Logger('Job');
  logger.log('Job server started — listening for jobs');
}

bootstrap();
