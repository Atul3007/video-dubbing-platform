import { SpeakerInfo, SpeakerSegment, TranscriptResult } from '../../common/types';

export const STT_PROVIDER = Symbol('STT_PROVIDER');
export const DIARIZATION_PROVIDER = Symbol('DIARIZATION_PROVIDER');
export const TRANSLATION_PROVIDER = Symbol('TRANSLATION_PROVIDER');
export const VOICE_PROVIDER = Symbol('VOICE_PROVIDER');
export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');

export interface DiarizationResult {
  speakers: SpeakerInfo[];
  segments: SpeakerSegment[];
}

export interface SpeechToTextProvider {
  readonly name: string;
  transcribe(audioPath: string, speakers?: SpeakerSegment[]): Promise<TranscriptResult>;
  detectLanguage(audioPath: string): Promise<string>;
  healthCheck(): Promise<boolean>;
}

export interface DiarizationProvider {
  readonly name: string;
  diarize(audioPath: string): Promise<DiarizationResult>;
  healthCheck(): Promise<boolean>;
}

export interface TranslationProvider {
  readonly name: string;
  translate(
    segments: SpeakerSegment[],
    sourceLanguage: string,
    targetLanguage: string,
  ): Promise<SpeakerSegment[]>;
  healthCheck(): Promise<boolean>;
}

export interface VoiceGenerationResult {
  audioPath: string;
  durationMs: number;
}

export interface VoiceProvider {
  readonly name: string;
  generateSpeech(
    text: string,
    speakerId: string,
    language: string,
    outputPath: string,
  ): Promise<VoiceGenerationResult>;
  cloneVoice(speakerId: string, sampleAudioPath: string): Promise<string>;
  healthCheck(): Promise<boolean>;
}

export interface StorageProvider {
  readonly name: string;
  upload(key: string, localPath: string): Promise<string>;
  download(key: string, localPath: string): Promise<void>;
  delete(key: string): Promise<void>;
  getUrl(key: string): Promise<string>;
  exists(key: string): Promise<boolean>;
  healthCheck(): Promise<boolean>;
}
