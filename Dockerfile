# ── Build stage ──────────────────────────────────────────────
FROM node:20-bookworm-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci && npm cache clean --force

COPY . .
RUN npm run build
RUN npm prune --omit=dev

# ── Production stage ─────────────────────────────────────────
FROM node:20-bookworm-slim AS production

WORKDIR /app

# ffmpeg for audio extract + video mux (used even with mock providers)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    ca-certificates \
  && apt-get clean \
  && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json
COPY config ./config

RUN mkdir -p /app/storage

ENV NODE_ENV=production
ENV PORT=3000
ENV STORAGE_LOCAL_PATH=/app/storage

EXPOSE 3000

CMD ["node", "dist/main.js"]
