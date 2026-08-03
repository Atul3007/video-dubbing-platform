import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Inject } from '@nestjs/common';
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

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    @Inject(STT_PROVIDER) private readonly stt: SpeechToTextProvider,
    @Inject(TRANSLATION_PROVIDER) private readonly translation: TranslationProvider,
    @Inject(VOICE_PROVIDER) private readonly voice: VoiceProvider,
    @Inject(DIARIZATION_PROVIDER) private readonly diarization: DiarizationProvider,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Health check' })
  async check() {
    const [stt, translation, voice, diarization, storage] = await Promise.all([
      this.stt.healthCheck(),
      this.translation.healthCheck(),
      this.voice.healthCheck(),
      this.diarization.healthCheck(),
      this.storage.healthCheck(),
    ]);

    const healthy = stt && translation && voice && diarization && storage;

    return {
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      providers: {
        stt: { name: this.stt.name, healthy: stt },
        translation: { name: this.translation.name, healthy: translation },
        voice: { name: this.voice.name, healthy: voice },
        diarization: { name: this.diarization.name, healthy: diarization },
        storage: { name: this.storage.name, healthy: storage },
      },
    };
  }
}
