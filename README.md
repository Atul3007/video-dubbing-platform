# Video Dubbing Platform

AI-powered video dubbing platform built with **NestJS**, **BullMQ**, **PostgreSQL**, and **Redis**.

## Features

- Video upload (MP4, MOV, AVI, MKV) with validation
- Multi-step dubbing pipeline (diarization → STT → translation → voice → sync)
- Configurable AI providers via environment variables
- Background job processing with BullMQ
- REST APIs for upload, status, transcripts, downloads, retry, cancel
- SRT subtitle generation
- Swagger API docs at `/docs`
- Docker Compose deployment

## Quick Start (Docker)

```powershell
cd video-dubbing-platform
copy .env.docker .env
docker compose up --build -d
```

- **Swagger:** http://localhost:3000/docs
- **Health:** http://localhost:3000/api/v1/health

Default providers are **mock** — fast, reliable, no API keys (ideal for demos and walkthrough video).

## Optional: Free Real AI Stack

For Whisper + LibreTranslate + edge-tts (slower, requires more disk/RAM):

```powershell
copy .env.free-stack.example .env
docker compose -f docker-compose.yml -f docker-compose.free.yml up --build -d
```

See [Configuration Guide](docs/CONFIGURATION.md).

## Project Structure

```
src/
├── config/                 # Configuration service (.env + YAML)
├── providers/              # AI provider abstractions + implementations
├── modules/jobs/           # REST API + entities
├── modules/processing/     # Pipeline + BullMQ worker
├── main.ts                 # API entry point
└── worker.ts               # Background worker entry point
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/jobs/upload` | Upload video |
| GET | `/api/v1/jobs` | List jobs |
| GET | `/api/v1/jobs/:id/status` | Processing status |
| GET | `/api/v1/jobs/:id/transcript` | Transcript + speakers |
| GET | `/api/v1/jobs/:id/logs` | Processing logs |
| GET | `/api/v1/jobs/:id/download/:lang/video` | Download dubbed video |
| GET | `/api/v1/jobs/:id/download/:lang/subtitles` | Download SRT |
| POST | `/api/v1/jobs/:id/retry` | Retry failed job |
| POST | `/api/v1/jobs/:id/cancel` | Cancel job |

## Local Development

```powershell
npm install
copy .env.example .env
# Start PostgreSQL + Redis locally, then:
npm run start:dev          # API
npm run start:worker:dev   # Worker (second terminal)
```

## Tests

```powershell
npm test
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Design Decisions](docs/DESIGN_DECISIONS.md)
- [Configuration Guide](docs/CONFIGURATION.md)
- [Docker Guide](docs/DOCKER.md)
- [Assignment Review & Walkthrough Script](docs/ASSIGNMENT_REVIEW_AND_WALKTHROUGH.md)
- [1-Page Presentation Script](docs/ONE_PAGE_PRESENTATION_SCRIPT.md)
