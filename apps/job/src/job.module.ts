import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@app/database';
import { JobsModule } from '@app/jobs';
import { DefaultQueueProcessor } from './processors/default-queue.processor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    DatabaseModule.forRootAsync(),
    JobsModule.forRootAsync(),
  ],
  providers: [DefaultQueueProcessor],
})
export class JobModule {}
