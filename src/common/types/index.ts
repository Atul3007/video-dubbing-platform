export enum JobStatus {
  PENDING = 'pending',
  QUEUED = 'queued',
  EXTRACTING_AUDIO = 'extracting_audio',
  DIARIZING = 'diarizing',
  TRANSCRIBING = 'transcribing',
  TRANSLATING = 'translating',
  GENERATING_VOICE = 'generating_voice',
  SYNCHRONIZING = 'synchronizing',
  RENDERING = 'rendering',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum ProcessingStep {
  UPLOAD = 'upload',
  EXTRACT_AUDIO = 'extract_audio',
  DIARIZATION = 'diarization',
  SPEECH_TO_TEXT = 'speech_to_text',
  TRANSLATION = 'translation',
  VOICE_GENERATION = 'voice_generation',
  SYNC = 'sync',
  RENDER = 'render',
}

export interface SpeakerSegment {
  speakerId: string;
  startMs: number;
  endMs: number;
  text: string;
  translatedText?: string;
}

export interface SpeakerInfo {
  id: string;
  label: string;
  totalDurationMs: number;
  voiceProfileId?: string;
}

export interface TranscriptResult {
  language: string;
  segments: SpeakerSegment[];
  speakers: SpeakerInfo[];
  fullText: string;
}

export interface TranslationResult {
  targetLanguage: string;
  segments: SpeakerSegment[];
  fullText: string;
}

export interface DubbingJobPayload {
  jobId: string;
  sourceLanguage?: string;
  targetLanguages: string[];
  videoPath: string;
  originalFilename: string;
}

export interface ProcessingLogEntry {
  timestamp: string;
  step: ProcessingStep;
  level: 'info' | 'warn' | 'error';
  message: string;
  metadata?: Record<string, unknown>;
}

export interface ProviderHealth {
  provider: string;
  healthy: boolean;
  latencyMs?: number;
  error?: string;
}
