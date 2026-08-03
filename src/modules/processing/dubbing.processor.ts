import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ProcessingPipelineService } from '../processing/processing-pipeline.service';
import { DubbingJobPayload } from '../../common/types';

export const DUBBING_QUEUE = 'video-dubbing-jobs';

@Processor(DUBBING_QUEUE, {
  concurrency: 5,
})
export class DubbingProcessor extends WorkerHost {
  private readonly logger = new Logger(DubbingProcessor.name);

  constructor(private readonly pipeline: ProcessingPipelineService) {
    super();
  }

  async process(job: Job<DubbingJobPayload>): Promise<void> {
    this.logger.log(`Processing job ${job.data.jobId} (attempt ${job.attemptsMade + 1})`);
    await this.pipeline.processJob(job.data.jobId);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<DubbingJobPayload>, error: Error): void {
    this.logger.error(`Job ${job.data.jobId} failed: ${error.message}`);
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<DubbingJobPayload>): void {
    this.logger.log(`Job ${job.data.jobId} completed`);
  }
}
