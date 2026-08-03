import { Injectable } from '@nestjs/common';
import {
  DiarizationResult,
  DiarizationProvider,
} from '../interfaces';
import { SpeakerInfo, SpeakerSegment } from '../../common/types';

@Injectable()
export class MockDiarizationProvider implements DiarizationProvider {
  readonly name = 'mock';

  async diarize(_audioPath: string): Promise<DiarizationResult> {
    const speakers: SpeakerInfo[] = [
      { id: 'speaker_1', label: 'Speaker 1', totalDurationMs: 15000 },
      { id: 'speaker_2', label: 'Speaker 2', totalDurationMs: 12000 },
    ];

    const segments: SpeakerSegment[] = [
      {
        speakerId: 'speaker_1',
        startMs: 0,
        endMs: 5000,
        text: '',
      },
      {
        speakerId: 'speaker_2',
        startMs: 5000,
        endMs: 10000,
        text: '',
      },
      {
        speakerId: 'speaker_1',
        startMs: 10000,
        endMs: 15000,
        text: '',
      },
    ];

    return { speakers, segments };
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}
