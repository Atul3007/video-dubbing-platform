import { Injectable, Logger } from '@nestjs/common';
import { ConfigurationService } from '../config/configuration.service';
import {
  DiarizationProvider,
  SpeechToTextProvider,
  StorageProvider,
  TranslationProvider,
  VoiceProvider,
} from './interfaces';
import { MockDiarizationProvider } from './diarization/mock-diarization.provider';
import { FfmpegDiarizationProvider } from './diarization/ffmpeg-diarization.provider';
import { MockSttProvider } from './speech-to-text/mock-stt.provider';
import { WhisperSttProvider } from './speech-to-text/whisper-stt.provider';
import { MockTranslationProvider } from './translation/mock-translation.provider';
import { LibreTranslateProvider } from './translation/libretranslate.provider';
import { MockVoiceProvider } from './voice/mock-voice.provider';
import { EdgeTtsVoiceProvider } from './voice/edge-tts-voice.provider';
import { LocalStorageProvider } from './storage/local-storage.provider';

@Injectable()
export class ProviderFactoryService {
  private readonly logger = new Logger(ProviderFactoryService.name);

  constructor(
    private readonly config: ConfigurationService,
    private readonly mockDiarization: MockDiarizationProvider,
    private readonly ffmpegDiarization: FfmpegDiarizationProvider,
    private readonly mockStt: MockSttProvider,
    private readonly whisperStt: WhisperSttProvider,
    private readonly mockTranslation: MockTranslationProvider,
    private readonly libreTranslate: LibreTranslateProvider,
    private readonly mockVoice: MockVoiceProvider,
    private readonly edgeTtsVoice: EdgeTtsVoiceProvider,
    private readonly localStorage: LocalStorageProvider,
  ) {}

  getDiarizationProvider(): DiarizationProvider {
    return this.resolveProvider(this.config.diarizationProvider, {
      mock: this.mockDiarization,
      ffmpeg: this.ffmpegDiarization,
    });
  }

  getSttProvider(): SpeechToTextProvider {
    return this.resolveProvider(this.config.sttProvider, {
      mock: this.mockStt,
      whisper: this.whisperStt,
    });
  }

  getTranslationProvider(): TranslationProvider {
    return this.resolveProvider(this.config.translationProvider, {
      mock: this.mockTranslation,
      libretranslate: this.libreTranslate,
    });
  }

  getVoiceProvider(): VoiceProvider {
    return this.resolveProvider(this.config.voiceProvider, {
      mock: this.mockVoice,
      'edge-tts': this.edgeTtsVoice,
    });
  }

  getStorageProvider(): StorageProvider {
    const name = this.config.storageProvider;
    if (name === 'local') {
      return this.localStorage;
    }
    this.logger.warn(`Storage provider '${name}' not implemented, falling back to local`);
    return this.localStorage;
  }

  async executeWithFallback<T>(
    chain: string[],
    executor: (providerName: string) => Promise<T>,
  ): Promise<T> {
    let lastError: Error | undefined;
    for (const providerName of chain) {
      try {
        return await executor(providerName);
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(`Provider '${providerName}' failed: ${lastError.message}`);
      }
    }
    throw lastError ?? new Error('All providers in fallback chain failed');
  }

  private resolveProvider<T extends { name: string }>(
    configured: string,
    registry: Record<string, T>,
  ): T {
    const provider = registry[configured];
    if (!provider) {
      this.logger.warn(`Provider '${configured}' not registered, using mock`);
      return registry.mock;
    }
    return provider;
  }
}
