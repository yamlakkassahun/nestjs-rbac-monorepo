import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { JobName, QUEUE_DEFAULT } from '@app/jobs/constants';
import { SendWelcomeEmailPayload } from '@app/jobs/interfaces/send-welcome-email.payload';

@Processor(QUEUE_DEFAULT)
export class DefaultQueueProcessor extends WorkerHost {
  private readonly logger = new Logger(DefaultQueueProcessor.name);

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case JobName.SEND_WELCOME_EMAIL:
        await this.handleWelcomeEmail(job as Job<SendWelcomeEmailPayload>);
        break;
      default:
        this.logger.warn(`Unknown job: ${job.name}`);
    }
  }

  private async handleWelcomeEmail(job: Job<SendWelcomeEmailPayload>) {
    const { email, firstName, userId } = job.data;
    // Placeholder — swap for a real mailer (SES, SendGrid, etc.)
    this.logger.log(
      `[welcome-email] user=${userId} to=${email} name=${firstName}`,
    );
  }
}
