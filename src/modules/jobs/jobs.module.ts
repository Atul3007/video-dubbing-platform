import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DubbingJobEntity } from './entities/dubbing-job.entity';
import { JobOutputEntity } from './entities/job-output.entity';
import { JobsService } from './jobs.service';
import { JobsController } from './jobs.controller';
import { ProcessingModule } from '../processing/processing.module';
import { ProvidersModule } from '../../providers/providers.module';
import { VideoValidationService } from '../../common/utils/video-validation.service';
import { ConfigurationService } from '../../config/configuration.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([DubbingJobEntity, JobOutputEntity]),
    ProvidersModule,
    forwardRef(() => ProcessingModule),
  ],
  controllers: [JobsController],
  providers: [JobsService, VideoValidationService, ConfigurationService],
  exports: [JobsService],
})
export class JobsModule {}
