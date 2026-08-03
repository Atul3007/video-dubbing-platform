import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

export class UploadVideoDto {
  @ApiProperty({ example: 'es,fr', description: 'Comma-separated target language codes' })
  @IsString()
  @Matches(/^[a-z]{2}(,[a-z]{2})*$/i, {
    message: 'targetLanguages must be comma-separated 2-letter codes (e.g. es,fr)',
  })
  targetLanguages!: string;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  sourceLanguage?: string;
}
