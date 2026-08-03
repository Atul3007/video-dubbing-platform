import { SubtitleService } from '../src/common/utils/subtitle.service';
import { SpeakerSegment } from '../src/common/types';

describe('SubtitleService', () => {
  const service = new SubtitleService();

  it('generates valid SRT format', () => {
    const segments: SpeakerSegment[] = [
      { speakerId: 's1', startMs: 0, endMs: 2500, text: 'Hello world', translatedText: 'Hola mundo' },
      { speakerId: 's2', startMs: 3000, endMs: 5500, text: 'Goodbye' },
    ];

    const srt = service.generateSrt(segments, true);

    expect(srt).toContain('1\n');
    expect(srt).toContain('00:00:00,000 --> 00:00:02,500');
    expect(srt).toContain('Hola mundo');
    expect(srt).toContain('Goodbye');
  });

  it('uses original text when translation flag is false', () => {
    const segments: SpeakerSegment[] = [
      { speakerId: 's1', startMs: 0, endMs: 1000, text: 'Hello', translatedText: 'Hola' },
    ];
    const srt = service.generateSrt(segments, false);
    expect(srt).toContain('Hello');
    expect(srt).not.toContain('Hola');
  });
});
