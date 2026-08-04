# Docker Setup Guide

## Default setup (mock providers — recommended for demo/video)

Fast, reliable, no large image downloads:

```powershell
copy .env.docker .env
docker compose up --build -d
```

Services: **postgres**, **redis**, **api**, **worker**

## Optional: free real AI stack

Requires more disk/RAM and slower processing. See `.env.free-stack.example`.

```powershell
copy .env.free-stack.example .env
docker compose -f docker-compose.yml -f docker-compose.free.yml up -d --build
```

Adds **libretranslate** service and Whisper/edge-tts env vars.

## Services (default)

| Service | URL / Port | Purpose |
|---------|------------|---------|
| API | http://localhost:3000 | REST API |
| Swagger | http://localhost:3000/docs | API docs |
| PostgreSQL | localhost:5432 | Job database |
| Redis | localhost:6379 | Job queue |
| Worker | background | Processes jobs |

## Useful commands

```powershell
docker compose ps
docker compose logs -f worker
docker compose down
docker compose build api && docker compose up -d
```

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Job stuck at 40% | Real Whisper enabled — use mock providers or short video |
| Worker crash loop | Rebuild: `docker compose build --no-cache api` |
| Port in use | Stop local Postgres/Redis or change ports in compose file |
