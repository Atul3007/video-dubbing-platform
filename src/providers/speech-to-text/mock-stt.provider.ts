import { Injectable } from '@nestjs/common';
import { SpeechToTextProvider } from '../interfaces';
import { SpeakerSegment, TranscriptResult } from '../../common/types';

@Injectable()
export class MockSttProvider implements SpeechToTextProvider {
  readonly name = 'mock';

  async transcribe(_audioPath: string, speakers?: SpeakerSegment[]): Promise<TranscriptResult> {
    const segments: SpeakerSegment[] = speakers?.length
      ? speakers.map((s, i) => ({
          ...s,
          text: this.mockText(s.speakerId, i),
        }))
      : [
          {
            speakerId: 'speaker_1',
            startMs: 0,
            endMs: 5000,
            text: 'Hello, welcome to our product demo.',
          },
          {
            speakerId: 'speaker_2',
            startMs: 5000,
            endMs: 10000,
            text: 'Thanks! Let me explain the key features.',
          },
          {
            speakerId: 'speaker_1',
            startMs: 10000,
            endMs: 15000,
            text: 'That sounds great. Please go ahead.',
          },
        ];

    const speakerMap = new Map<string, { id: string; label: string; totalDurationMs: number }>();
    for (const seg of segments) {
      const existing = speakerMap.get(seg.speakerId);
      const duration = seg.endMs - seg.startMs;
      if (existing) {
        existing.totalDurationMs += duration;
      } else {
        speakerMap.set(seg.speakerId, {
          id: seg.speakerId,
          label: seg.speakerId.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          totalDurationMs: duration,
        });
      }
    }

    return {
      language: 'en',
      segments,
      speakers: Array.from(speakerMap.values()),
      fullText: segments.map((s) => s.text).join(' '),
    };
  }

  async detectLanguage(_audioPath: string): Promise<string> {
    return 'en';
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }

  private mockText(speakerId: string, index: number): string {
    const texts: Record<string, string[]> = {
      speaker_1: ['Hello, welcome to our product demo.', 'That sounds great. Please go ahead.'],
      speaker_2: ['Thanks! Let me explain the key features.'],
    };
    return texts[speakerId]?.[index] ?? `Mock transcript from ${speakerId}.`;
  }
}
