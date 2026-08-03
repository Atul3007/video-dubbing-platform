# Design Decisions

## NestJS + BullMQ

Chosen for strong TypeScript support, modular DI, and mature queue integration. BullMQ provides reliable job processing with retries, concurrency control, and Redis backing.

## Provider Abstraction Pattern

Each AI capability (STT, translation, voice, diarization, storage) uses an interface + factory pattern. New providers are added by implementing the interface and registering in `ProviderFactoryService` — no changes to pipeline code.

## Mock Providers by Default

Enables full pipeline testing without API keys or GPU. Swap to real providers via environment variables when ready.

## Separate API and Worker Processes

The API stays responsive under load; workers scale independently. Same codebase, different entry points (`main.ts` vs `worker.ts`).

## PostgreSQL for Job State

Relational model fits job metadata, speaker info, transcripts, and audit logs. TypeORM provides migrations and entity mapping.

## Local Storage First

`LocalStorageProvider` for development; S3/MinIO interface ready for production. Storage key paths are abstracted (`uploads/`, `outputs/`).

## Configuration Layers

1. Environment variables (12-factor, secrets)
2. YAML config file (`config/default.yaml`) for non-secret defaults
3. `ConfigurationService` merges both with env taking precedence

## Trade-offs

| Decision | Benefit | Cost |
|----------|---------|------|
| Mock ffmpeg/audio | Runs without system deps | Not real lip-sync yet |
| TypeORM synchronize in dev | Fast iteration | Must use migrations in prod |
| Single queue | Simplicity | May need priority queues at scale |

## Future Enhancements

- Real ffmpeg integration for audio extraction and muxing
- WebSocket/SSE progress streaming
- OpenAI/Deepgram/ElevenLabs provider implementations
- Kubernetes manifests and CI/CD pipeline
