import { Module } from '@nestjs/common';
import { ConfigurationService } from '../config/configuration.service';
import { FfmpegService } from '../common/utils/ffmpeg.service';
import {
  DIARIZATION_PROVIDER,
  STT_PROVIDER,
  STORAGE_PROVIDER,
  TRANSLATION_PROVIDER,
  VOICE_PROVIDER,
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
import { ProviderFactoryService } from './provider-factory.service';

@Module({
  providers: [
    ConfigurationService,
    FfmpegService,
    MockDiarizationProvider,
    FfmpegDiarizationProvider,
    MockSttProvider,
    WhisperSttProvider,
    MockTranslationProvider,
    LibreTranslateProvider,
    MockVoiceProvider,
    EdgeTtsVoiceProvider,
    LocalStorageProvider,
    ProviderFactoryService,
    {
      provide: DIARIZATION_PROVIDER,
      useFactory: (factory: ProviderFactoryService) => factory.getDiarizationProvider(),
      inject: [ProviderFactoryService],
    },
    {
      provide: STT_PROVIDER,
      useFactory: (factory: ProviderFactoryService) => factory.getSttProvider(),
      inject: [ProviderFactoryService],
    },
    {
      provide: TRANSLATION_PROVIDER,
      useFactory: (factory: ProviderFactoryService) => factory.getTranslationProvider(),
      inject: [ProviderFactoryService],
    },
    {
      provide: VOICE_PROVIDER,
      useFactory: (factory: ProviderFactoryService) => factory.getVoiceProvider(),
      inject: [ProviderFactoryService],
    },
    {
      provide: STORAGE_PROVIDER,
      useFactory: (factory: ProviderFactoryService) => factory.getStorageProvider(),
      inject: [ProviderFactoryService],
    },
  ],
  exports: [
    DIARIZATION_PROVIDER,
    STT_PROVIDER,
    TRANSLATION_PROVIDER,
    VOICE_PROVIDER,
    STORAGE_PROVIDER,
    ProviderFactoryService,
    FfmpegService,
  ],
})
export class ProvidersModule {}
