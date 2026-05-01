FROM node:20-slim AS builder

WORKDIR /app

RUN npm install -g pnpm

COPY package.json ./
RUN pnpm install --no-frozen-lockfile

COPY . .
RUN pnpm build

# ── Production stage ──────────────────────────────────────────────────────────
FROM node:20-slim AS production

WORKDIR /app

RUN npm install -g pnpm && \
    apt-get update && apt-get install -y default-mysql-client curl poppler-utils --no-install-recommends && \
    rm -rf /var/lib/apt/lists/*

COPY package.json ./
RUN pnpm install --no-frozen-lockfile --prod

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/shared ./shared
COPY --from=builder /app/seed-demo-accounts.mjs ./seed-demo-accounts.mjs
COPY start.sh ./start.sh
COPY --from=builder /app/uploads ./uploads_seed
RUN chmod +x start.sh

RUN mkdir -p /app/server/public/downloads

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=5 \
  CMD curl -f http://localhost:3000/api/health || exit 1

CMD ["./start.sh"]
