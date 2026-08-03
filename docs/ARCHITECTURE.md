# Architecture

## High-Level Overview

```mermaid
flowchart TB
    Client[Client / Postman] --> API[NestJS API]
    API --> DB[(PostgreSQL)]
    API --> Redis[(Redis / BullMQ)]
    Redis --> Worker[Dubbing Worker]
    Worker --> Pipeline[Processing Pipeline]
    Pipeline --> STT[STT Provider]
    Pipeline --> Trans[Translation Provider]
    Pipeline --> Voice[Voice Provider]
    Pipeline --> Storage[Storage Provider]
    Worker --> DB
    Pipeline --> Storage
```

## Components

### API Service (`main.ts`)
- Handles REST requests
- Validates uploads
- Enqueues jobs to BullMQ
- Serves status, transcripts, downloads

### Worker Service (`worker.ts`)
- Consumes jobs from BullMQ queue
- Runs the multi-step dubbing pipeline
- Updates job status in PostgreSQL

### Processing Pipeline

1. **Extract Audio** — Pull video from storage, extract audio track
2. **Diarization** — Identify speakers and segment boundaries
3. **Speech-to-Text** — Generate timestamped transcript per speaker
4. **Translation** — Translate segments per target language
5. **Voice Generation** — Generate dubbed audio per speaker/segment
6. **Synchronization** — Align dubbed audio with video timing
7. **Render** — Produce final dubbed video + SRT subtitles

### Provider Abstraction Layer

All AI services implement interfaces in `src/providers/interfaces/`:

- `SpeechToTextProvider`
- `DiarizationProvider`
- `TranslationProvider`
- `VoiceProvider`
- `StorageProvider`

Switch providers via `STT_PROVIDER`, `TRANSLATION_PROVIDER`, etc. in `.env`.

### Queue Architecture

- **BullMQ** backed by Redis
- Job ID matches dubbing job UUID
- Exponential backoff retries (configurable)
- Separate API and worker processes for horizontal scaling

## Scaling Strategy

| Load | Approach |
|------|----------|
| 5 videos | Single API + 1-2 workers |
| 500 videos | Multiple worker replicas, Redis cluster |
| 5,000 videos | K8s HPA on workers, S3 storage, read replicas |

Workers are stateless; scale horizontally. Storage and DB are external.

## Failure Recovery

- BullMQ retries with exponential backoff
- `/jobs/:id/retry` for manual retry
- Processing logs stored per job for debugging
- Provider fallback chain (configurable in `default.yaml`)

## Observability

- Structured logs via NestJS Logger
- Per-job processing logs in DB
- Health endpoint checks all providers
- Ready for Prometheus metrics (`ENABLE_METRICS=true`)

## Deployment

- **Dev**: `npm run start:dev` + `npm run start:worker:dev`
- **Prod**: Docker Compose (API + Worker + Postgres + Redis + MinIO)
- **K8s**: Separate deployments for API and workers with shared Redis/Postgres
