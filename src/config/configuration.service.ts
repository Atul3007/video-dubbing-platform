import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';

export interface AppConfig {
  processing: {
    maxUploadSizeMb: number;
    maxVideoDurationSeconds: number;
    allowedVideoFormats: string[];
    maxConcurrentUploads: number;
    maxConcurrentJobs: number;
    processingTimeoutMs: number;
    retryCount: number;
    queueMaxLength: number;
  };
  providers: {
    stt: string;
    translation: string;
    voice: string;
    diarization: string;
    fallback: {
      enabled: boolean;
      stt: string[];
      translation: string[];
      voice: string[];
    };
  };
  storage: {
    provider: string;
    localPath: string;
  };
  queue: {
    name: string;
  };
}

@Injectable()
export class ConfigurationService {
  private readonly logger = new Logger(ConfigurationService.name);
  private fileConfig: Partial<AppConfig> = {};

  constructor(private readonly configService: ConfigService) {
    this.loadYamlConfig();
  }

  private loadYamlConfig(): void {
    const configPath = path.join(process.cwd(), 'config', 'default.yaml');
    if (fs.existsSync(configPath)) {
      try {
        const content = fs.readFileSync(configPath, 'utf-8');
        this.fileConfig = yaml.parse(content) as Partial<AppConfig>;
        this.logger.log(`Loaded config from ${configPath}`);
      } catch (error) {
        this.logger.warn(`Failed to load YAML config: ${(error as Error).message}`);
      }
    }
  }

  get maxUploadSizeBytes(): number {
    const mb =
      this.configService.get<number>('MAX_UPLOAD_SIZE_MB') ??
      this.fileConfig.processing?.maxUploadSizeMb ??
      500;
    return mb * 1024 * 1024;
  }

  get maxVideoDurationSeconds(): number {
    return (
      this.configService.get<number>('MAX_VIDEO_DURATION_SECONDS') ??
      this.fileConfig.processing?.maxVideoDurationSeconds ??
      600
    );
  }

  get allowedVideoFormats(): string[] {
    const envFormats = this.configService.get<string>('ALLOWED_VIDEO_FORMATS');
    if (envFormats) {
      return envFormats.split(',').map((f) => f.trim().toLowerCase());
    }
    return this.fileConfig.processing?.allowedVideoFormats ?? ['mp4', 'mov', 'avi', 'mkv'];
  }

  get maxConcurrentJobs(): number {
    return (
      this.configService.get<number>('MAX_CONCURRENT_JOBS') ??
      this.fileConfig.processing?.maxConcurrentJobs ??
      5
    );
  }

  get processingTimeoutMs(): number {
    return (
      this.configService.get<number>('PROCESSING_TIMEOUT_MS') ??
      this.fileConfig.processing?.processingTimeoutMs ??
      1_800_000
    );
  }

  get retryCount(): number {
    return (
      this.configService.get<number>('RETRY_COUNT') ??
      this.fileConfig.processing?.retryCount ??
      3
    );
  }

  get sttProvider(): string {
    return (
      this.configService.get<string>('STT_PROVIDER') ??
      this.fileConfig.providers?.stt ??
      'mock'
    );
  }

  get translationProvider(): string {
    return (
      this.configService.get<string>('TRANSLATION_PROVIDER') ??
      this.fileConfig.providers?.translation ??
      'mock'
    );
  }

  get voiceProvider(): string {
    return (
      this.configService.get<string>('VOICE_PROVIDER') ??
      this.fileConfig.providers?.voice ??
      'mock'
    );
  }

  get diarizationProvider(): string {
    return (
      this.configService.get<string>('DIARIZATION_PROVIDER') ??
      this.fileConfig.providers?.diarization ??
      'mock'
    );
  }

  get storageProvider(): string {
    return (
      this.configService.get<string>('STORAGE_PROVIDER') ??
      this.fileConfig.storage?.provider ??
      'local'
    );
  }

  get storageLocalPath(): string {
    return (
      this.configService.get<string>('STORAGE_LOCAL_PATH') ??
      this.fileConfig.storage?.localPath ??
      './storage'
    );
  }

  get queueName(): string {
    return (
      this.configService.get<string>('QUEUE_NAME') ??
      this.fileConfig.queue?.name ??
      'video-dubbing-jobs'
    );
  }

  get fallbackEnabled(): boolean {
    return this.fileConfig.providers?.fallback?.enabled ?? true;
  }

  get sttFallbackChain(): string[] {
    return this.fileConfig.providers?.fallback?.stt ?? [this.sttProvider];
  }

  get translationFallbackChain(): string[] {
    return this.fileConfig.providers?.fallback?.translation ?? [this.translationProvider];
  }

  get voiceFallbackChain(): string[] {
    return this.fileConfig.providers?.fallback?.voice ?? [this.voiceProvider];
  }
}
