import { Injectable, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  DIARIZATION_PROVIDER,
  STT_PROVIDER,
  STORAGE_PROVIDER,
  TRANSLATION_PROVIDER,
  VOICE_PROVIDER,
  DiarizationProvider,
  SpeechToTextProvider,
  StorageProvider,
  TranslationProvider,
  VoiceProvider,
} from '../../providers/interfaces';
import { JobsService } from '../jobs/jobs.service';
import { SubtitleService } from '../../common/utils/subtitle.service';
import { JobStatus, ProcessingStep, SpeakerSegment } from '../../common/types';
import { ConfigurationService } from '../../config/configuration.service';

@Injectable()
export class ProcessingPipelineService {
  private readonly logger = new Logger(ProcessingPipelineService.name);

  constructor(
    private readonly jobsService: JobsService,
    private readonly subtitleService: SubtitleService,
    private readonly config: ConfigurationService,
    @Inject(DIARIZATION_PROVIDER) private readonly diarization: DiarizationProvider,
    @Inject(STT_PROVIDER) private readonly stt: SpeechToTextProvider,
    @Inject(TRANSLATION_PROVIDER) private readonly translation: TranslationProvider,
    @Inject(VOICE_PROVIDER) private readonly voice: VoiceProvider,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  async processJob(jobId: string): Promise<void> {
    const job = await this.jobsService.findById(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    if (job.status === JobStatus.CANCELLED) {
      this.logger.log(`Job ${jobId} was cancelled, skipping`);
      return;
    }

    const workDir = path.join(process.cwd(), 'storage', 'work', jobId);
    fs.mkdirSync(workDir, { recursive: true });

    try {
      await this.runStep(jobId, JobStatus.EXTRACTING_AUDIO, ProcessingStep.EXTRACT_AUDIO, 10, async () => {
        const videoLocal = path.join(workDir, 'source' + path.extname(job.originalFilename));
        await this.storage.download(job.sourceVideoKey, videoLocal);
        const audioPath = path.join(workDir, 'audio.wav');
        await this.extractAudio(videoLocal, audioPath);
        return { audioPath, videoLocal };
      });

      const { audioPath } = await this.getWorkContext(workDir);

      await this.runStep(jobId, JobStatus.DIARIZING, ProcessingStep.DIARIZATION, 25, async () => {
        const result = await this.diarization.diarize(audioPath);
        await this.jobsService.updateStatus(jobId, JobStatus.DIARIZING, {
          speakers: result.speakers,
          progressPercent: 25,
        });
        fs.writeFileSync(path.join(workDir, 'diarization.json'), JSON.stringify(result));
        return result;
      });

      await this.runStep(jobId, JobStatus.TRANSCRIBING, ProcessingStep.SPEECH_TO_TEXT, 40, async () => {
        const diarization = JSON.parse(
          fs.readFileSync(path.join(workDir, 'diarization.json'), 'utf-8'),
        );
        const transcript = await this.stt.transcribe(audioPath, diarization.segments);
        await this.jobsService.updateStatus(jobId, JobStatus.TRANSCRIBING, {
          sourceLanguage: transcript.language,
          transcript: transcript.segments,
          progressPercent: 40,
        });
        fs.writeFileSync(path.join(workDir, 'transcript.json'), JSON.stringify(transcript));
        return transcript;
      });

      const transcript = JSON.parse(fs.readFileSync(path.join(workDir, 'transcript.json'), 'utf-8'));

      for (const targetLanguage of job.targetLanguages) {
        await this.processTargetLanguage(jobId, workDir, transcript, targetLanguage);
      }

      await this.jobsService.updateStatus(jobId, JobStatus.COMPLETED, {
        progressPercent: 100,
        currentStep: undefined,
      });
      await this.jobsService.appendLog(jobId, ProcessingStep.RENDER, 'info', 'Processing completed');
    } catch (error) {
      const message = (error as Error).message;
      this.logger.error(`Job ${jobId} failed: ${message}`);
      await this.jobsService.updateStatus(jobId, JobStatus.FAILED, { errorMessage: message });
      await this.jobsService.appendLog(jobId, ProcessingStep.RENDER, 'error', message);
      throw error;
    }
  }

  private async processTargetLanguage(
    jobId: string,
    workDir: string,
    transcript: { language: string; segments: SpeakerSegment[] },
    targetLanguage: string,
  ): Promise<void> {
    await this.runStep(jobId, JobStatus.TRANSLATING, ProcessingStep.TRANSLATION, 55, async () => {
      const translated = await this.translation.translate(
        transcript.segments,
        transcript.language,
        targetLanguage,
      );
      fs.writeFileSync(
        path.join(workDir, `translated_${targetLanguage}.json`),
        JSON.stringify(translated),
      );
      return translated;
    });

    const translated: SpeakerSegment[] = JSON.parse(
      fs.readFileSync(path.join(workDir, `translated_${targetLanguage}.json`), 'utf-8'),
    );

    await this.runStep(jobId, JobStatus.GENERATING_VOICE, ProcessingStep.VOICE_GENERATION, 70, async () => {
      const voiceDir = path.join(workDir, 'voice', targetLanguage);
      fs.mkdirSync(voiceDir, { recursive: true });

      for (const segment of translated) {
        const text = segment.translatedText ?? segment.text;
        const outPath = path.join(voiceDir, `${segment.speakerId}_${segment.startMs}.wav`);
        await this.voice.generateSpeech(text, segment.speakerId, targetLanguage, outPath);
      }
    });

    await this.runStep(jobId, JobStatus.SYNCHRONIZING, ProcessingStep.SYNC, 85, async () => {
      // Best-effort sync: merge voice segments (mock copies source video as dubbed output)
      const dubbedPath = path.join(workDir, `dubbed_${targetLanguage}.mp4`);
      const sourceVideo = path.join(workDir, 'source' + path.extname((await this.jobsService.findById(jobId))!.originalFilename));
      fs.copyFileSync(sourceVideo, dubbedPath);
    });

    await this.runStep(jobId, JobStatus.RENDERING, ProcessingStep.RENDER, 95, async () => {
      const dubbedLocal = path.join(workDir, `dubbed_${targetLanguage}.mp4`);
      const dubbedKey = `outputs/${jobId}/dubbed_${targetLanguage}.mp4`;
      await this.storage.upload(dubbedKey, dubbedLocal);

      const srtContent = this.subtitleService.generateSrt(translated, true);
      const srtLocal = path.join(workDir, `subtitles_${targetLanguage}.srt`);
      fs.writeFileSync(srtLocal, srtContent, 'utf-8');
      const srtKey = `outputs/${jobId}/subtitles_${targetLanguage}.srt`;
      await this.storage.upload(srtKey, srtLocal);

      await this.jobsService.saveOutput({
        jobId,
        targetLanguage,
        dubbedVideoKey: dubbedKey,
        subtitleKey: srtKey,
        translatedTranscript: translated,
      });
    });
  }

  private async runStep<T>(
    jobId: string,
    status: JobStatus,
    step: ProcessingStep,
    progress: number,
    fn: () => Promise<T>,
  ): Promise<T> {
    const job = await this.jobsService.findById(jobId);
    if (job?.status === JobStatus.CANCELLED) {
      throw new Error('Job cancelled');
    }

    await this.jobsService.updateStatus(jobId, status, { currentStep: step, progressPercent: progress });
    await this.jobsService.appendLog(jobId, step, 'info', `Starting ${step}`);

    const result = await fn();
    await this.jobsService.appendLog(jobId, step, 'info', `Completed ${step}`);
    return result;
  }

  private async extractAudio(videoPath: string, audioPath: string): Promise<void> {
    // Mock: create silent wav placeholder (replace with ffmpeg in production)
    const sampleRate = 16000;
    const durationSec = 15;
    const numSamples = sampleRate * durationSec;
    const dataSize = numSamples * 2;
    const buffer = Buffer.alloc(44 + dataSize);
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(1, 22);
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(sampleRate * 2, 28);
    buffer.writeUInt16LE(2, 32);
    buffer.writeUInt16LE(16, 34);
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);
    fs.writeFileSync(audioPath, buffer);
    this.logger.debug(`Extracted audio placeholder to ${audioPath} from ${videoPath}`);
  }

  private async getWorkContext(workDir: string): Promise<{ audioPath: string }> {
    return { audioPath: path.join(workDir, 'audio.wav') };
  }
}
