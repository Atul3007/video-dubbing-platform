import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { DubbingJobEntity } from './dubbing-job.entity';
import { SpeakerSegment } from '../../../common/types';

@Entity('job_outputs')
export class JobOutputEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'job_id' })
  jobId!: string;

  @ManyToOne(() => DubbingJobEntity, (job) => job.outputs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_id' })
  job!: DubbingJobEntity;

  @Column({ name: 'target_language' })
  targetLanguage!: string;

  @Column({ name: 'dubbed_video_key', nullable: true })
  dubbedVideoKey?: string;

  @Column({ name: 'subtitle_key', nullable: true })
  subtitleKey?: string;

  @Column({ name: 'translated_transcript', type: 'simple-json', nullable: true })
  translatedTranscript?: SpeakerSegment[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
