import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { JobsService } from '../jobs/jobs.service';
import { DUBBING_QUEUE } from './dubbing.processor';
import { ConfigurationService } from '../../config/configuration.service';
import { JobStatus, DubbingJobPayload } from '../../common/types';

@Injectable()
export class QueueService {
  constructor(
    @InjectQueue(DUBBING_QUEUE) private readonly queue: Queue<DubbingJobPayload>,
    private readonly jobsService: JobsService,
    private readonly config: ConfigurationService,
  ) {}

  async enqueueJob(jobId: string): Promise<string> {
    const job = await this.jobsService.findById(jobId);
    if (!job) {
      throw new NotFoundException(`Job ${jobId} not found`);
    }

    const waitingCount = await this.queue.getWaitingCount();
    if (waitingCount >= this.config.retryCount * 100) {
      throw new Error('Queue is at capacity');
    }

    const bullJob = await this.queue.add(
      'process-dubbing',
      {
        jobId: job.id,
        targetLanguages: job.targetLanguages,
        videoPath: job.sourceVideoKey,
        originalFilename: job.originalFilename,
        sourceLanguage: job.sourceLanguage,
      },
      {
        jobId: job.id,
        attempts: this.config.retryCount,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    );

    await this.jobsService.updateStatus(jobId, JobStatus.QUEUED, {
      bullJobId: bullJob.id,
    });

    return bullJob.id!;
  }

  async retryJob(jobId: string): Promise<string> {
    const job = await this.jobsService.findById(jobId);
    if (!job) {
      throw new NotFoundException(`Job ${jobId} not found`);
    }

    if (job.status !== JobStatus.FAILED) {
      throw new Error('Only failed jobs can be retried');
    }

    await this.jobsService.incrementRetry(jobId);

    const existing = await this.queue.getJob(jobId);
    if (existing) {
      await existing.remove();
    }

    return this.enqueueJob(jobId);
  }

  async cancelJob(jobId: string): Promise<void> {
    const bullJob = await this.queue.getJob(jobId);
    if (bullJob) {
      const state = await bullJob.getState();
      if (state === 'active') {
        await bullJob.moveToFailed(new Error('Cancelled by user'), jobId, true);
      } else {
        await bullJob.remove();
      }
    }
    await this.jobsService.cancelJob(jobId);
  }
}
