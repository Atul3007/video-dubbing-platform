import { Injectable } from '@nestjs/common';
import { SpeakerSegment } from '../../common/types';

@Injectable()
export class SubtitleService {
  generateSrt(segments: SpeakerSegment[], useTranslation = false): string {
    const lines: string[] = [];
    let index = 1;

    for (const segment of segments) {
      const text = useTranslation && segment.translatedText ? segment.translatedText : segment.text;
      if (!text?.trim()) continue;

      lines.push(String(index));
      lines.push(`${this.formatTime(segment.startMs)} --> ${this.formatTime(segment.endMs)}`);
      lines.push(text.trim());
      lines.push('');
      index++;
    }

    return lines.join('\n');
  }

  private formatTime(ms: number): string {
    const hours = Math.floor(ms / 3_600_000);
    const minutes = Math.floor((ms % 3_600_000) / 60_000);
    const seconds = Math.floor((ms % 60_000) / 1000);
    const millis = ms % 1000;
    return `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(seconds)},${String(millis).padStart(3, '0')}`;
  }

  private pad(value: number): string {
    return String(value).padStart(2, '0');
  }
}
