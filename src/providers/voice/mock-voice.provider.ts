import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { VoiceGenerationResult, VoiceProvider } from '../interfaces';

@Injectable()
export class MockVoiceProvider implements VoiceProvider {
  readonly name = 'mock';

  async generateSpeech(
    text: string,
    speakerId: string,
    _language: string,
    outputPath: string,
  ): Promise<VoiceGenerationResult> {
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Placeholder WAV header + minimal PCM silence (~1s per 100 chars, min 1s)
    const durationMs = Math.max(1000, Math.ceil(text.length / 100) * 1000);
    const sampleRate = 16000;
    const numSamples = Math.floor((durationMs / 1000) * sampleRate);
    const buffer = this.createSilentWav(numSamples, sampleRate);

    fs.writeFileSync(outputPath, buffer);

    return { audioPath: outputPath, durationMs };
  }

  async cloneVoice(speakerId: string, _sampleAudioPath: string): Promise<string> {
    return `voice_profile_${speakerId}`;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }

  private createSilentWav(numSamples: number, sampleRate: number): Buffer {
    const dataSize = numSamples * 2;
    const buffer = Buffer.alloc(44 + dataSize);

    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(1, 22);
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(sampleRate * 2, 28);
    buffer.writeUInt16LE(2, 32);
    buffer.writeUInt16LE(16, 34);
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    return buffer;
  }
}
