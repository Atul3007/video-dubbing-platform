import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProcessingModule } from './modules/processing/processing.module';
import { DubbingProcessor } from './modules/processing/dubbing.processor';
import { JobsModule } from './modules/jobs/jobs.module';
import { ProvidersModule } from './providers/providers.module';
import { DubbingJobEntity } from './modules/jobs/entities/dubbing-job.entity';
import { JobOutputEntity } from './modules/jobs/entities/job-output.entity';
import { ConfigurationService } from './config/configuration.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '.env.example'] }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get('DB_USERNAME', 'postgres'),
        password: config.get('DB_PASSWORD', 'postgres'),
        database: config.get('DB_DATABASE', 'video_dubbing'),
        entities: [DubbingJobEntity, JobOutputEntity],
        synchronize: config.get('NODE_ENV') !== 'production',
      }),
    }),
    ProvidersModule,
    JobsModule,
    ProcessingModule,
  ],
  providers: [ConfigurationService, DubbingProcessor],
})
export class WorkerModule {}
