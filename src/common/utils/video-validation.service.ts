import { BadRequestException, Injectable } from '@nestjs/common';
import * as path from 'path';
import { ConfigurationService } from '../../config/configuration.service';

@Injectable()
export class VideoValidationService {
  constructor(private readonly config: ConfigurationService) {}

  validateUpload(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    if (file.size > this.config.maxUploadSizeBytes) {
      throw new BadRequestException(
        `File exceeds maximum size of ${this.config.maxUploadSizeBytes / (1024 * 1024)}MB`,
      );
    }

    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    if (!this.config.allowedVideoFormats.includes(ext)) {
      throw new BadRequestException(
        `Unsupported format '.${ext}'. Allowed: ${this.config.allowedVideoFormats.join(', ')}`,
      );
    }
  }

  validateDuration(durationSeconds: number): void {
    if (durationSeconds > this.config.maxVideoDurationSeconds) {
      throw new BadRequestException(
        `Video duration ${durationSeconds}s exceeds maximum of ${this.config.maxVideoDurationSeconds}s`,
      );
    }
  }
}
