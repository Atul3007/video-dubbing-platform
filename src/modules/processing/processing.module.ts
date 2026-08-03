import { Module, forwardRef } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ProcessingPipelineService } from './processing-pipeline.service';
import { DubbingProcessor, DUBBING_QUEUE } from './dubbing.processor';
import { QueueService } from './queue.service';
import { JobsModule } from '../jobs/jobs.module';
import { ProvidersModule } from '../../providers/providers.module';
import { SubtitleService } from '../../common/utils/subtitle.service';
import { ConfigurationService } from '../../config/configuration.service';

@Module({
  imports: [
    forwardRef(() => JobsModule),
    ProvidersModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST', 'localhost'),
          port: config.get<number>('REDIS_PORT', 6379),
          password: config.get('REDIS_PASSWORD') || undefined,
        },
      }),
    }),
    BullModule.registerQueue({ name: DUBBING_QUEUE }),
  ],
  providers: [
    ProcessingPipelineService,
    QueueService,
    SubtitleService,
    ConfigurationService,
  ],
  exports: [ProcessingPipelineService, QueueService, BullModule],
})
export class ProcessingModule {}
