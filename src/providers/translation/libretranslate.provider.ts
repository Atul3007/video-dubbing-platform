import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TranslationProvider } from '../interfaces';
import { SpeakerSegment } from '../../common/types';

interface LibreTranslateResponse {
  translatedText: string;
}

@Injectable()
export class LibreTranslateProvider implements TranslationProvider {
  readonly name = 'libretranslate';
  private readonly logger = new Logger(LibreTranslateProvider.name);
  private readonly baseUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = this.configService.get<string>(
      'LIBRETRANSLATE_URL',
      'http://localhost:5000',
    );
  }

  async translate(
    segments: SpeakerSegment[],
    sourceLanguage: string,
    targetLanguage: string,
  ): Promise<SpeakerSegment[]> {
    const results: SpeakerSegment[] = [];

    for (const segment of segments) {
      if (!segment.text?.trim()) {
        results.push({ ...segment, translatedText: '' });
        continue;
      }

      try {
        const translatedText = await this.translateText(
          segment.text,
          sourceLanguage,
          targetLanguage,
        );
        results.push({ ...segment, translatedText });
      } catch (error) {
        this.logger.warn(
          `LibreTranslate failed for segment, using original: ${(error as Error).message}`,
        );
        results.push({ ...segment, translatedText: segment.text });
      }
    }

    return results;
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/languages`, {
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  private async translateText(
    text: string,
    sourceLanguage: string,
    targetLanguage: string,
  ): Promise<string> {
    const response = await fetch(`${this.baseUrl}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: text,
        source: this.normalizeLang(sourceLanguage),
        target: this.normalizeLang(targetLanguage),
        format: 'text',
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`LibreTranslate HTTP ${response.status}`);
    }

    const data = (await response.json()) as LibreTranslateResponse;
    return data.translatedText;
  }

  private normalizeLang(code: string): string {
    return code.toLowerCase().split('-')[0];
  }
}
