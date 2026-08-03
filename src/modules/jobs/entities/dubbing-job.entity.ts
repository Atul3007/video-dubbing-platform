import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { JobStatus, ProcessingLogEntry, SpeakerInfo, SpeakerSegment } from '../../../common/types';
import { JobOutputEntity } from './job-output.entity';

@Entity('dubbing_jobs')
export class DubbingJobEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'original_filename' })
  originalFilename!: string;

  @Column({ name: 'source_video_key' })
  sourceVideoKey!: string;

  @Column({ name: 'source_language', nullable: true })
  sourceLanguage?: string;

  @Column({ name: 'target_languages', type: 'simple-json' })
  targetLanguages!: string[];

  @Column({ type: 'varchar', default: JobStatus.PENDING })
  status!: JobStatus;

  @Column({ name: 'progress_percent', type: 'int', default: 0 })
  progressPercent!: number;

  @Column({ name: 'current_step', nullable: true })
  currentStep?: string;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage?: string;

  @Column({ name: 'retry_count', type: 'int', default: 0 })
  retryCount!: number;

  @Column({ name: 'video_duration_seconds', type: 'float', nullable: true })
  videoDurationSeconds?: number;

  @Column({ name: 'speakers', type: 'simple-json', nullable: true })
  speakers?: SpeakerInfo[];

  @Column({ name: 'transcript', type: 'simple-json', nullable: true })
  transcript?: SpeakerSegment[];

  @Column({ name: 'processing_logs', type: 'simple-json', default: '[]' })
  processingLogs!: ProcessingLogEntry[];

  @Column({ name: 'bull_job_id', nullable: true })
  bullJobId?: string;

  @OneToMany(() => JobOutputEntity, (output) => output.job, { cascade: true })
  outputs!: JobOutputEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
