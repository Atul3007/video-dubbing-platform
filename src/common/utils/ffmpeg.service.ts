import { Injectable, Logger } from '@nestjs/common';
import { execFile } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execFileAsync = promisify(execFile);

export interface SilenceRegion {
  startMs: number;
  endMs: number;
}

@Injectable()
export class FfmpegService {
  private readonly logger = new Logger(FfmpegService.name);

  async isAvailable(): Promise<boolean> {
    try {
      await execFileAsync('ffmpeg', ['-version']);
      return true;
    } catch {
      return false;
    }
  }

  async extractAudio(videoPath: string, audioPath: string): Promise<void> {
    fs.mkdirSync(path.dirname(audioPath), { recursive: true });
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      videoPath,
      '-vn',
      '-acodec',
      'pcm_s16le',
      '-ar',
      '16000',
      '-ac',
      '1',
      audioPath,
    ]);
    this.logger.debug(`Extracted audio to ${audioPath}`);
  }

  async getMediaDurationMs(filePath: string): Promise<number> {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ]);
    const seconds = parseFloat(stdout.trim());
    return Math.round(seconds * 1000);
  }

  async convertToWav(inputPath: string, outputPath: string): Promise<void> {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      inputPath,
      '-acodec',
      'pcm_s16le',
      '-ar',
      '16000',
      '-ac',
      '1',
      outputPath,
    ]);
  }

  async detectSpeechRegions(audioPath: string): Promise<SilenceRegion[]> {
    const totalDurationMs = await this.getMediaDurationMs(audioPath);
    let stderr = '';

    try {
      await execFileAsync(
        'ffmpeg',
        ['-i', audioPath, '-af', 'silencedetect=noise=-35dB:d=0.4', '-f', 'null', '-'],
        { maxBuffer: 10 * 1024 * 1024 },
      );
    } catch (error) {
      stderr = (error as { stderr?: string | Buffer }).stderr?.toString() ?? '';
    }

    return this.parseSilenceRegions(stderr, totalDurationMs);
  }

  async mixSegmentAudios(
    segments: Array<{ filePath: string; startMs: number }>,
    totalDurationMs: number,
    outputPath: string,
  ): Promise<void> {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    if (segments.length === 0) {
      await this.createSilentWav(outputPath, totalDurationMs);
      return;
    }

    const totalSec = (totalDurationMs / 1000).toFixed(3);
    const args: string[] = ['-y', '-f', 'lavfi', '-i', `anullsrc=r=16000:cl=mono`, '-t', totalSec];

    for (const seg of segments) {
      args.push('-i', seg.filePath);
    }

    const filterParts = segments.map((seg, i) => {
      const delay = seg.startMs;
      return `[${i + 1}:a]adelay=${delay}|${delay}[a${i}]`;
    });

    const mixInputs = segments.map((_, i) => `[a${i}]`).join('');
    const filterComplex = `${filterParts.join(';')};[0]${mixInputs}amix=inputs=${segments.length + 1}:duration=longest:dropout_transition=0[out]`;

    args.push('-filter_complex', filterComplex, '-map', '[out]', outputPath);
    await execFileAsync('ffmpeg', args);
  }

  async muxVideoWithAudio(videoPath: string, audioPath: string, outputPath: string): Promise<void> {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      videoPath,
      '-i',
      audioPath,
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-shortest',
      outputPath,
    ]);
  }

  private parseSilenceRegions(stderr: string, totalDurationMs: number): SilenceRegion[] {
    const silenceStarts: number[] = [];
    const silenceEnds: number[] = [];

    for (const line of stderr.split('\n')) {
      const startMatch = line.match(/silence_start: ([\d.]+)/);
      const endMatch = line.match(/silence_end: ([\d.]+)/);
      if (startMatch) silenceStarts.push(parseFloat(startMatch[1]) * 1000);
      if (endMatch) silenceEnds.push(parseFloat(endMatch[1]) * 1000);
    }

    const speechRegions: SilenceRegion[] = [];
    let cursor = 0;

    for (let i = 0; i < silenceStarts.length; i++) {
      const silenceStart = silenceStarts[i];
      if (silenceStart > cursor + 300) {
        speechRegions.push({ startMs: cursor, endMs: silenceStart });
      }
      cursor = silenceEnds[i] ?? silenceStart;
    }

    if (cursor < totalDurationMs - 300) {
      speechRegions.push({ startMs: cursor, endMs: totalDurationMs });
    }

    if (speechRegions.length === 0) {
      speechRegions.push({ startMs: 0, endMs: totalDurationMs });
    }

    return speechRegions;
  }

  private async createSilentWav(outputPath: string, durationMs: number): Promise<void> {
    const durationSec = (durationMs / 1000).toFixed(3);
    await execFileAsync('ffmpeg', [
      '-y',
      '-f',
      'lavfi',
      '-i',
      'anullsrc=r=16000:cl=mono',
      '-t',
      durationSec,
      outputPath,
    ]);
  }
}
