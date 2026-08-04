import { Injectable, Logger } from '@nestjs/common';
import { execFile } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import { VoiceGenerationResult, VoiceProvider } from '../interfaces';
import { FfmpegService } from '../../common/utils/ffmpeg.service';

const execFileAsync = promisify(execFile);

const LANGUAGE_VOICES: Record<string, string[]> = {
  en: ['en-US-JennyNeural', 'en-US-GuyNeural'],
  es: ['es-ES-ElviraNeural', 'es-ES-AlvaroNeural'],
  fr: ['fr-FR-DeniseNeural', 'fr-FR-HenriNeural'],
  de: ['de-DE-KatjaNeural', 'de-DE-ConradNeural'],
  hi: ['hi-IN-SwaraNeural', 'hi-IN-MadhurNeural'],
  pt: ['pt-BR-FranciscaNeural', 'pt-BR-AntonioNeural'],
  it: ['it-IT-ElsaNeural', 'it-IT-DiegoNeural'],
};

@Injectable()
export class EdgeTtsVoiceProvider implements VoiceProvider {
  readonly name = 'edge-tts';
  private readonly logger = new Logger(EdgeTtsVoiceProvider.name);

  constructor(private readonly ffmpeg: FfmpegService) {}

  async generateSpeech(
    text: string,
    speakerId: string,
    language: string,
    outputPath: string,
  ): Promise<VoiceGenerationResult> {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    const voice = this.resolveVoice(speakerId, language);
    const mp3Path = outputPath.replace(/\.wav$/i, '.mp3');

    await execFileAsync('edge-tts', [
      '--voice',
      voice,
      '--text',
      text,
      '--write-media',
      mp3Path,
    ]);

    await this.ffmpeg.convertToWav(mp3Path, outputPath);

    if (fs.existsSync(mp3Path)) {
      fs.unlinkSync(mp3Path);
    }

    const durationMs = await this.ffmpeg.getMediaDurationMs(outputPath);
    return { audioPath: outputPath, durationMs };
  }

  async cloneVoice(speakerId: string, _sampleAudioPath: string): Promise<string> {
    return `edge_tts_${speakerId}`;
  }

  async healthCheck(): Promise<boolean> {
    try {
      await execFileAsync('edge-tts', ['--list-voices']);
      return true;
    } catch (error) {
      this.logger.warn(`edge-tts not available: ${(error as Error).message}`);
      return false;
    }
  }

  private resolveVoice(speakerId: string, language: string): string {
    const lang = language.toLowerCase().split('-')[0];
    const voices = LANGUAGE_VOICES[lang] ?? LANGUAGE_VOICES.en;
    const speakerIndex = parseInt(speakerId.replace(/\D/g, ''), 10) || 1;
    return voices[(speakerIndex - 1) % voices.length];
  }
}
