import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DubbingJobEntity } from './entities/dubbing-job.entity';
import { JobOutputEntity } from './entities/job-output.entity';
import { JobStatus, ProcessingLogEntry, ProcessingStep } from '../../common/types';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    @InjectRepository(DubbingJobEntity)
    private readonly jobRepo: Repository<DubbingJobEntity>,
    @InjectRepository(JobOutputEntity)
    private readonly outputRepo: Repository<JobOutputEntity>,
  ) {}

  async createJob(data: {
    originalFilename: string;
    sourceVideoKey: string;
    targetLanguages: string[];
    sourceLanguage?: string;
    videoDurationSeconds?: number;
  }): Promise<DubbingJobEntity> {
    const job = this.jobRepo.create({
      ...data,
      status: JobStatus.PENDING,
      progressPercent: 0,
      processingLogs: [],
    });
    return this.jobRepo.save(job);
  }

  async findById(id: string): Promise<DubbingJobEntity | null> {
    return this.jobRepo.findOne({ where: { id }, relations: ['outputs'] });
  }

  async findAll(limit = 50, offset = 0): Promise<DubbingJobEntity[]> {
    return this.jobRepo.find({
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async updateStatus(
    jobId: string,
    status: JobStatus,
    updates: Partial<DubbingJobEntity> = {},
  ): Promise<DubbingJobEntity> {
    const job = await this.findById(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }
    Object.assign(job, { status, ...updates });
    return this.jobRepo.save(job);
  }

  async appendLog(
    jobId: string,
    step: ProcessingStep,
    level: ProcessingLogEntry['level'],
    message: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    const job = await this.findById(jobId);
    if (!job) return;

    const entry: ProcessingLogEntry = {
      timestamp: new Date().toISOString(),
      step,
      level,
      message,
      metadata,
    };

    job.processingLogs = [...(job.processingLogs ?? []), entry];
    await this.jobRepo.save(job);
  }

  async saveOutput(output: Partial<JobOutputEntity>): Promise<JobOutputEntity> {
    const entity = this.outputRepo.create(output);
    return this.outputRepo.save(entity);
  }

  async getOutput(jobId: string, language: string): Promise<JobOutputEntity | null> {
    return this.outputRepo.findOne({ where: { jobId, targetLanguage: language } });
  }

  async incrementRetry(jobId: string): Promise<number> {
    const job = await this.findById(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);
    job.retryCount += 1;
    job.status = JobStatus.QUEUED;
    job.errorMessage = undefined;
    await this.jobRepo.save(job);
    return job.retryCount;
  }

  async cancelJob(jobId: string): Promise<DubbingJobEntity> {
    return this.updateStatus(jobId, JobStatus.CANCELLED, {
      progressPercent: 0,
      currentStep: undefined,
    });
  }
}
