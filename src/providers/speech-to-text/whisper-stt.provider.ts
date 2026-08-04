import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import { SpeechToTextProvider } from '../interfaces';
import { SpeakerInfo, SpeakerSegment, TranscriptResult } from '../../common/types';

interface WhisperTranscriptionResult {
  text?: string;
  chunks?: Array<{ text: string; timestamp: [number, number | null] }>;
  language?: string;
}

type WhisperPipeline = {
  (
    audio: Float32Array,
    options: { return_timestamps: boolean; chunk_length_s: number; stride_length_s: number },
  ): Promise<WhisperTranscriptionResult>;
};

@Injectable()
export class WhisperSttProvider implements SpeechToTextProvider {
  readonly name = 'whisper';
  private readonly logger = new Logger(WhisperSttProvider.name);
  private transcriber: WhisperPipeline | null = null;
  private readonly modelId: string;

  constructor(private readonly configService: ConfigService) {
    this.modelId = this.configService.get<string>('WHISPER_MODEL', 'Xenova/whisper-tiny');
  }

  private async getTranscriber(): Promise<WhisperPipeline> {
    if (!this.transcriber) {
      this.logger.log(`Loading Whisper model: ${this.modelId}`);
      const { pipeline } = await import('@xenova/transformers');
      this.transcriber = await pipeline('automatic-speech-recognition', this.modelId) as WhisperPipeline;
      this.logger.log('Whisper model loaded');
    }
    return this.transcriber;
  }

  async transcribe(audioPath: string, speakerSegments?: SpeakerSegment[]): Promise<TranscriptResult> {
    const transcriber = await this.getTranscriber();
    const audio = await this.loadAudioSamples(audioPath);
    this.logger.log(`Loaded ${audio.length} audio samples for Whisper transcription`);

    const result = await transcriber(audio, {
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5,
    });

    const chunks = result.chunks ?? [];
    const language = result.language ?? 'en';

    let segments: SpeakerSegment[];

    if (speakerSegments?.length) {
      segments = this.mapChunksToSpeakers(chunks, speakerSegments);
    } else {
      segments = chunks
        .filter((c) => c.text?.trim())
        .map((chunk) => ({
          speakerId: 'speaker_1',
          startMs: Math.round((chunk.timestamp[0] ?? 0) * 1000),
          endMs: Math.round((chunk.timestamp[1] ?? chunk.timestamp[0] ?? 0) * 1000),
          text: chunk.text.trim(),
        }));

      if (segments.length === 0) {
        const text = result.text?.trim() ?? '';
        segments = [{ speakerId: 'speaker_1', startMs: 0, endMs: 5000, text }];
      }
    }

    const speakerMap = new Map<string, SpeakerInfo>();
    for (const seg of segments) {
      const duration = Math.max(seg.endMs - seg.startMs, 0);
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

    return {
      language,
      segments,
      speakers: Array.from(speakerMap.values()),
      fullText: segments.map((s) => s.text).join(' '),
    };
  }

  async detectLanguage(audioPath: string): Promise<string> {
    const result = await this.transcribe(audioPath);
    return result.language;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }

  private async loadAudioSamples(audioPath: string): Promise<Float32Array> {
    const { WaveFile } = await import('wavefile');
    const buffer = fs.readFileSync(audioPath);
    const wav = new WaveFile(buffer);
    wav.toBitDepth('32f');
    wav.toSampleRate(16000);

    let samples = wav.getSamples() as Float32Array | Float32Array[] | number[];
    if (Array.isArray(samples)) {
      samples = samples[0];
    }

    if (samples instanceof Float32Array) {
      return samples;
    }

    return Float32Array.from(samples as ArrayLike<number>);
  }

  private mapChunksToSpeakers(
    chunks: Array<{ text: string; timestamp: [number, number | null] }>,
    speakerSegments: SpeakerSegment[],
  ): SpeakerSegment[] {
    return speakerSegments.map((seg) => {
      const segStart = seg.startMs / 1000;
      const segEnd = seg.endMs / 1000;
      const text = chunks
        .filter((c) => {
          const start = c.timestamp[0] ?? 0;
          return start >= segStart - 0.5 && start < segEnd;
        })
        .map((c) => c.text.trim())
        .join(' ')
        .trim();

      return { ...seg, text: text || seg.text || '' };
    });
  }
}
