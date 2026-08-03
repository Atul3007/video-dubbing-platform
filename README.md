# Video Dubbing Platform

AI-powered video dubbing platform built with **NestJS**, **BullMQ**, **PostgreSQL**, and **Redis**.

## Features

- Video upload (MP4, MOV, AVI, MKV) with validation
- Speaker diarization, STT, translation, voice generation pipeline
- Configurable AI providers (mock, Whisper, OpenAI, ElevenLabs, etc.)
- Background job processing with BullMQ
- REST APIs for upload, status, transcripts, downloads, retry, cancel
- SRT subtitle generation
- Swagger API docs at `/docs`

## Project Structure

```
src/
├── config/           # Configuration service
├── providers/        # AI provider abstractions (STT, translation, voice, storage)
├── modules/
│   ├── jobs/         # REST API + job entities
│   ├── processing/   # Pipeline + queue
│   └── health/       # Health checks
├── common/           # Shared types & utilities
├── main.ts           # API entry point
└── worker.ts         # Background worker entry point
```

## Quick Start (Code Only — No Docker Yet)

### 1. Install dependencies

```bash
cd C:\Users\hp\Projects\video-dubbing-platform
npm install
```

### 2. Copy environment file

```bash
copy .env.example .env
```

### 3. Start PostgreSQL & Redis

You'll need these running locally (or skip to Docker setup later):
- PostgreSQL on `localhost:5432`
- Redis on `localhost:6379`

### 4. Run the API

```bash
npm run start:dev
```

### 5. Run the worker (separate terminal)

```bash
npm run start:worker:dev
```

### 6. Test the API

- Swagger UI: http://localhost:3000/docs
- Health check: http://localhost:3000/api/v1/health

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/jobs/upload` | Upload video |
| GET | `/api/v1/jobs` | List jobs |
| GET | `/api/v1/jobs/:id/status` | Get status |
| GET | `/api/v1/jobs/:id/transcript` | Get transcript |
| GET | `/api/v1/jobs/:id/logs` | Processing logs |
| GET | `/api/v1/jobs/:id/download/:lang/video` | Download dubbed video |
| GET | `/api/v1/jobs/:id/download/:lang/subtitles` | Download SRT |
| POST | `/api/v1/jobs/:id/retry` | Retry failed job |
| POST | `/api/v1/jobs/:id/cancel` | Cancel job |

## Configuration

See `.env.example` and `config/default.yaml`. All limits and provider selection are configurable without code changes.

Default providers are **mock** — works offline with no API keys.

## Tests

```bash
npm test
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Design Decisions](docs/DESIGN_DECISIONS.md)
- [Configuration Guide](docs/CONFIGURATION.md)

## Docker (Setup Later)

Docker Compose files will be added when you're ready to install Docker.
