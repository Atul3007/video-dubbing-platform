# Configuration Guide

## Environment Variables

Copy `.env.example` to `.env`.

### Application

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3000 | API port |
| `API_PREFIX` | api/v1 | URL prefix |
| `NODE_ENV` | development | Environment |

### Database

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | localhost | PostgreSQL host |
| `DB_PORT` | 5432 | PostgreSQL port |
| `DB_USERNAME` | postgres | DB user |
| `DB_PASSWORD` | postgres | DB password |
| `DB_DATABASE` | video_dubbing | Database name |

### Redis / Queue

| Variable | Default | Description |
|----------|---------|-------------|
| `REDIS_HOST` | localhost | Redis host |
| `REDIS_PORT` | 6379 | Redis port |
| `QUEUE_NAME` | video-dubbing-jobs | BullMQ queue name |

### Processing Limits

| Variable | Default | Description |
|----------|---------|-------------|
| `MAX_UPLOAD_SIZE_MB` | 500 | Max file size |
| `MAX_VIDEO_DURATION_SECONDS` | 600 | Max 10 min videos |
| `ALLOWED_VIDEO_FORMATS` | mp4,mov,avi,mkv | Comma-separated |
| `MAX_CONCURRENT_JOBS` | 5 | Worker concurrency |
| `RETRY_COUNT` | 3 | Job retry attempts |
| `PROCESSING_TIMEOUT_MS` | 1800000 | 30 min timeout |

### AI Providers

| Variable | Default | Options |
|----------|---------|---------|
| `STT_PROVIDER` | mock | mock, whisper, deepgram, openai |
| `TRANSLATION_PROVIDER` | mock | mock, openai, deepl, gemini |
| `VOICE_PROVIDER` | mock | mock, elevenlabs, azure, coqui |
| `DIARIZATION_PROVIDER` | mock | mock |
| `STORAGE_PROVIDER` | local | local, s3, minio |

### YAML Config

`config/default.yaml` provides defaults and fallback provider chains. Environment variables override YAML values.
