import { Injectable } from '@nestjs/common';
import { DiarizationProvider } from '../interfaces';
import { SpeakerInfo, SpeakerSegment } from '../../common/types';
import { FfmpegService } from '../../common/utils/ffmpeg.service';

@Injectable()
export class FfmpegDiarizationProvider implements DiarizationProvider {
  readonly name = 'ffmpeg';

  constructor(private readonly ffmpeg: FfmpegService) {}

  async diarize(audioPath: string): Promise<{ speakers: SpeakerInfo[]; segments: SpeakerSegment[] }> {
    const regions = await this.ffmpeg.detectSpeechRegions(audioPath);

    const segments: SpeakerSegment[] = regions.map((region, index) => ({
      speakerId: `speaker_${(index % 2) + 1}`,
      startMs: region.startMs,
      endMs: region.endMs,
      text: '',
    }));

    const speakerMap = new Map<string, SpeakerInfo>();
    for (const seg of segments) {
      const duration = seg.endMs - seg.startMs;
      const existing = speakerMap.get(seg.speakerId);
      if (existing) {
        existing.totalDurationMs += duration;
      } else {
        speakerMap.set(seg.speakerId, {
          id: seg.speakerId,
          label: seg.speakerId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          totalDurationMs: duration,
        });
      }
    }

    if (segments.length === 0) {
      const durationMs = await this.ffmpeg.getMediaDurationMs(audioPath);
      segments.push({ speakerId: 'speaker_1', startMs: 0, endMs: durationMs, text: '' });
      speakerMap.set('speaker_1', {
        id: 'speaker_1',
        label: 'Speaker 1',
        totalDurationMs: durationMs,
      });
    }

    return { speakers: Array.from(speakerMap.values()), segments };
  }

  async healthCheck(): Promise<boolean> {
    return this.ffmpeg.isAvailable();
  }
}
