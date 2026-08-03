import { Injectable } from '@nestjs/common';
import { TranslationProvider } from '../interfaces';
import { SpeakerSegment } from '../../common/types';

@Injectable()
export class MockTranslationProvider implements TranslationProvider {
  readonly name = 'mock';

  async translate(
    segments: SpeakerSegment[],
    _sourceLanguage: string,
    targetLanguage: string,
  ): Promise<SpeakerSegment[]> {
    return segments.map((seg) => ({
      ...seg,
      translatedText: `[${targetLanguage}] ${seg.text}`,
    }));
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}
