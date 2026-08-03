import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { JobName, QUEUE_DEFAULT } from './constants';
import { SendWelcomeEmailPayload } from './interfaces/send-welcome-email.payload';

@Injectable()
export class JobsService {
  constructor(
    @InjectQueue(QUEUE_DEFAULT) private readonly defaultQueue: Queue,
  ) {}

  enqueueWelcomeEmail(payload: SendWelcomeEmailPayload) {
    return this.defaultQueue.add(JobName.SEND_WELCOME_EMAIL, payload, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: 100,
      removeOnFail: 500,
    });
  }
}
