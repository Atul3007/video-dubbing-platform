import {
  Controller,
  Post,
  Get,
  Param,
  UploadedFile,
  UseInterceptors,
  Body,
  BadRequestException,
  Res,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiConsumes, ApiBody, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { JobsService } from '../jobs/jobs.service';
import { QueueService } from '../processing/queue.service';
import { VideoValidationService } from '../../common/utils/video-validation.service';
import { STORAGE_PROVIDER, StorageProvider } from '../../providers/interfaces';
import { Inject } from '@nestjs/common';
import { UploadVideoDto } from './dto/upload-video.dto';

@ApiTags('jobs')
@Controller('jobs')
export class JobsController {
  constructor(
    private readonly jobsService: JobsService,
    private readonly queueService: QueueService,
    private readonly videoValidation: VideoValidationService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload a video for dubbing' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        targetLanguages: { type: 'string', example: 'es,fr' },
        sourceLanguage: { type: 'string', example: 'en' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadVideo(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadVideoDto,
  ) {
    this.videoValidation.validateUpload(file);

    const targetLanguages = dto.targetLanguages
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);

    if (targetLanguages.length === 0) {
      throw new BadRequestException('At least one target language is required');
    }

    const ext = path.extname(file.originalname);
    const storageKey = `uploads/${uuidv4()}${ext}`;
    const tempPath = path.join(process.cwd(), 'storage', 'temp', `${uuidv4()}${ext}`);
    fs.mkdirSync(path.dirname(tempPath), { recursive: true });
    fs.writeFileSync(tempPath, file.buffer);
    await this.storage.upload(storageKey, tempPath);
    fs.unlinkSync(tempPath);

    const job = await this.jobsService.createJob({
      originalFilename: file.originalname,
      sourceVideoKey: storageKey,
      targetLanguages,
      sourceLanguage: dto.sourceLanguage,
    });

    const bullJobId = await this.queueService.enqueueJob(job.id);

    return {
      jobId: job.id,
      status: job.status,
      bullJobId,
      message: 'Video uploaded and queued for processing',
    };
  }

  @Get()
  @ApiOperation({ summary: 'List dubbing jobs' })
  async listJobs() {
    const jobs = await this.jobsService.findAll();
    return jobs.map((j) => this.toSummary(j));
  }

  @Get(':id/status')
  @ApiOperation({ summary: 'Get processing status' })
  async getStatus(@Param('id') id: string) {
    const job = await this.jobsService.findById(id);
    if (!job) throw new NotFoundException(`Job ${id} not found`);
    return this.toSummary(job);
  }

  @Get(':id/transcript')
  @ApiOperation({ summary: 'Get transcript' })
  async getTranscript(@Param('id') id: string) {
    const job = await this.jobsService.findById(id);
    if (!job) throw new NotFoundException(`Job ${id} not found`);
    return {
      jobId: job.id,
      sourceLanguage: job.sourceLanguage,
      speakers: job.speakers,
      segments: job.transcript,
    };
  }

  @Get(':id/logs')
  @ApiOperation({ summary: 'Get processing logs' })
  async getLogs(@Param('id') id: string) {
    const job = await this.jobsService.findById(id);
    if (!job) throw new NotFoundException(`Job ${id} not found`);
    return { jobId: job.id, logs: job.processingLogs };
  }

  @Get(':id/download/:language/video')
  @ApiOperation({ summary: 'Download dubbed video' })
  async downloadVideo(
    @Param('id') id: string,
    @Param('language') language: string,
    @Res() res: Response,
  ) {
    const output = await this.jobsService.getOutput(id, language);
    if (!output?.dubbedVideoKey) {
      throw new NotFoundException('Dubbed video not ready');
    }
    return this.streamFile(output.dubbedVideoKey, res, `dubbed_${language}.mp4`);
  }

  @Get(':id/download/:language/subtitles')
  @ApiOperation({ summary: 'Download subtitle file (SRT)' })
  async downloadSubtitles(
    @Param('id') id: string,
    @Param('language') language: string,
    @Res() res: Response,
  ) {
    const output = await this.jobsService.getOutput(id, language);
    if (!output?.subtitleKey) {
      throw new NotFoundException('Subtitles not ready');
    }
    return this.streamFile(output.subtitleKey, res, `subtitles_${language}.srt`);
  }

  @Post(':id/retry')
  @ApiOperation({ summary: 'Retry failed processing' })
  async retry(@Param('id') id: string) {
    const bullJobId = await this.queueService.retryJob(id);
    return { jobId: id, bullJobId, message: 'Job re-queued' };
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel processing' })
  async cancel(@Param('id') id: string) {
    await this.queueService.cancelJob(id);
    return { jobId: id, message: 'Job cancelled' };
  }

  private async streamFile(key: string, res: Response, filename: string): Promise<void> {
    const localPath = path.join(process.cwd(), 'storage', 'temp', uuidv4());
    fs.mkdirSync(path.dirname(localPath), { recursive: true });
    await this.storage.download(key, localPath);
    res.download(localPath, filename, () => {
      if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
    });
  }

  private toSummary(job: {
    id: string;
    status: string;
    progressPercent: number;
    currentStep?: string;
    originalFilename: string;
    targetLanguages: string[];
    sourceLanguage?: string;
    errorMessage?: string;
    createdAt: Date;
    updatedAt: Date;
    outputs?: { targetLanguage: string; dubbedVideoKey?: string; subtitleKey?: string }[];
  }) {
    return {
      jobId: job.id,
      status: job.status,
      progressPercent: job.progressPercent,
      currentStep: job.currentStep,
      originalFilename: job.originalFilename,
      targetLanguages: job.targetLanguages,
      sourceLanguage: job.sourceLanguage,
      errorMessage: job.errorMessage,
      outputs: job.outputs?.map((o) => ({
        language: o.targetLanguage,
        videoReady: !!o.dubbedVideoKey,
        subtitlesReady: !!o.subtitleKey,
      })),
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
    };
  }
}
