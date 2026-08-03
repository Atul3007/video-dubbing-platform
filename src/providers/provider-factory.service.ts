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
import { MockSttProvider } from './speech-to-text/mock-stt.provider';
import { MockTranslationProvider } from './translation/mock-translation.provider';
import { MockVoiceProvider } from './voice/mock-voice.provider';
import { LocalStorageProvider } from './storage/local-storage.provider';

@Injectable()
export class ProviderFactoryService {
  private readonly logger = new Logger(ProviderFactoryService.name);

  constructor(
    private readonly config: ConfigurationService,
    private readonly mockDiarization: MockDiarizationProvider,
    private readonly mockStt: MockSttProvider,
    private readonly mockTranslation: MockTranslationProvider,
    private readonly mockVoice: MockVoiceProvider,
    private readonly localStorage: LocalStorageProvider,
  ) {}

  getDiarizationProvider(): DiarizationProvider {
    return this.resolveProvider(this.config.diarizationProvider, {
      mock: this.mockDiarization,
    });
  }

  getSttProvider(): SpeechToTextProvider {
    return this.resolveProvider(this.config.sttProvider, {
      mock: this.mockStt,
    });
  }

  getTranslationProvider(): TranslationProvider {
    return this.resolveProvider(this.config.translationProvider, {
      mock: this.mockTranslation,
    });
  }

  getVoiceProvider(): VoiceProvider {
    return this.resolveProvider(this.config.voiceProvider, {
      mock: this.mockVoice,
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
